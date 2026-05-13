import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mic, MicOff, Volume2, VolumeX, MessageSquare, AudioLines, Sparkles } from 'lucide-react';
import { connectToLiveAI } from '../services/gemini';
import { float32ToPcm16, pcm16ToFloat32 } from '../lib/audio-utils';
import { cn } from '../lib/utils';

interface VoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  assistantName: string;
}

export function VoiceAssistant({ isOpen, onClose, assistantName }: VoiceAssistantProps) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [modelTranscription, setModelTranscription] = useState('');
  const [volume, setVolume] = useState(0);
  
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);

  const cleanup = useCallback(() => {
    if (sessionRef.current) {
      if (typeof sessionRef.current.close === 'function') {
        try {
          sessionRef.current.close();
        } catch (e) {}
      }
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    isPlayingRef.current = false;
    audioQueueRef.current = [];
  }, []);

  const playNextInQueue = useCallback(() => {
    if (audioQueueRef.current.length === 0 || isPlayingRef.current || !audioContextRef.current) {
      if (audioQueueRef.current.length === 0) setStatus('listening');
      return;
    }

    isPlayingRef.current = true;
    setStatus('speaking');
    const chunk = audioQueueRef.current.shift()!;
    
    const buffer = audioContextRef.current.createBuffer(1, chunk.length, 16000);
    buffer.getChannelData(0).set(chunk);
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    source.onended = () => {
      isPlayingRef.current = false;
      playNextInQueue();
    };
    
    source.start();
  }, []);

  const startSession = useCallback(async () => {
    try {
      setStatus('connecting');
      setErrorMessage(null);
      cleanup();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      
      const callbacks = {
        onopen: async () => {
          if (!audioContextRef.current) return;
          
          setStatus('listening');
          try {
            if (audioContextRef.current.state === 'suspended') {
              await audioContextRef.current.resume();
            }
          } catch (e) {
            console.error("Failed to resume audio context:", e);
          }
          
          sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
          processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
          
          let activeSession: any = null;
          sessionRef.current.then((session: any) => {
            activeSession = session;
          }).catch((err: any) => {
            console.error("Session failed to initialize for audio processing:", err);
          });

          processorRef.current.onaudioprocess = (e) => {
            if (isMuted) return;
            if (!activeSession) return;
            
            const inputData = e.inputBuffer.getChannelData(0);
            
            // Calculate volume for UI
            let sum = 0;
            for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
            setVolume(Math.sqrt(sum / inputData.length));

            const base64Data = float32ToPcm16(inputData);
            
            try {
              activeSession.sendRealtimeInput({
                audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
              });
            } catch (error) {
              console.error("Failed to send audio data:", error);
            }
          };

          if (sourceRef.current && processorRef.current) {
            sourceRef.current.connect(processorRef.current);
            processorRef.current.connect(audioContextRef.current.destination);
          }
        },
        onmessage: (message: any) => {
          // Handle audio output
          const base64Audio = message.data || message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio) {
            const float32Data = pcm16ToFloat32(base64Audio);
            audioQueueRef.current.push(float32Data);
            playNextInQueue();
          }

          // Handle transcription
          const modelTranscript = message.text || message.serverContent?.modelTurn?.parts?.[0]?.audioTranscription?.text;
          if (modelTranscript) {
             setModelTranscription(prev => prev + modelTranscript);
          }

          // Handle user transcription
          const userTranscript = message.serverContent?.userTurn?.parts?.[0]?.audioTranscription?.text;
          if (userTranscript) {
             setTranscription(userTranscript);
             setModelTranscription(''); // Reset assistant text for new turn
          }

          // Handle interruption
          if (message.interrupted || message.serverContent?.interrupted) {
            audioQueueRef.current = [];
            isPlayingRef.current = false;
            setStatus('listening');
          }
        },
        onerror: (err: any) => {
          console.error("Live API Error Object:", err);
          setErrorMessage(err.message || "Connection failed. (Network Error)");
          setStatus('error');
        },
        onclose: () => {
          setStatus('idle');
        }
      };

      sessionRef.current = connectToLiveAI(callbacks, assistantName);
      
      // Handle the initial connection promise
      sessionRef.current.catch((err: any) => {
        console.error("Initial connection failed:", err);
        setErrorMessage(err.message || "Failed to establish a network connection to the AI.");
        setStatus('error');
        cleanup();
      });
      
    } catch (err: any) {
      console.error("Failed to start voice assistant:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage("Microphone permission denied. Please allow microphone access in your browser settings and try again.");
      } else {
        setErrorMessage(err.message || "Failed to start voice assistant. Please try again.");
      }
      setStatus('error');
    }
  }, [assistantName, cleanup, isMuted, playNextInQueue]);

  useEffect(() => {
    if (!isOpen) {
      cleanup();
    }
  }, [isOpen, cleanup]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-all"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1 w-full max-w-lg flex flex-col items-center justify-center space-y-12">

          {/* AI Avatar */}
          <div className="relative">
            <div className="w-48 h-48 relative flex items-center justify-center">
              {/* Outer Glows */}
              <motion.div
                animate={{
                  scale: status === 'speaking' ? [1, 1.2, 1] : status === 'listening' ? [1, 1.05, 1] : 1,
                  opacity: status === 'speaking' ? [0.3, 0.6, 0.3] : 0.2
                }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className={cn(
                  "absolute inset-0 rounded-full blur-3xl",
                  status === 'speaking' ? "bg-emerald-500" :
                  status === 'listening' ? "bg-indigo-500" : "bg-gray-800"
                )}
              />
              
              {/* Main Orb */}
              <motion.div
                animate={{
                  scale: status === 'speaking' ? [1, 1.1, 1] : 1,
                  rotate: status === 'speaking' ? 360 : 0
                }}
                transition={{ 
                  scale: { duration: 0.5, repeat: Infinity },
                  rotate: { duration: 20, repeat: Infinity, ease: "linear" }
                }}
                className={cn(
                  "w-32 h-32 rounded-full relative flex items-center justify-center overflow-hidden shadow-2xl transition-colors duration-1000",
                  status === 'speaking' ? "bg-emerald-600/80" : 
                  status === 'listening' ? "bg-indigo-600/80" : "bg-white/10"
                )}
              >
                {/* Internal Patterns/Waves */}
                <AnimatePresence>
                  {(status === 'speaking' || status === 'listening') && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0"
                    >
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(255,255,255,0.2)_100%)] animate-pulse" />
                      <div className="absolute inset-0 flex items-center justify-center">
                         <AudioLines className={cn(
                           "w-12 h-12",
                           status === 'speaking' ? "text-emerald-200" : "text-indigo-200"
                         )} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Orbital Particles */}
              <AnimatePresence>
                {status === 'speaking' && (
                  [0, 72, 144, 216, 288].map((deg, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ 
                        scale: 1, 
                        opacity: 1,
                        rotate: deg + 360,
                        x: Math.cos(deg * Math.PI / 180) * 80,
                        y: Math.sin(deg * Math.PI / 180) * 80
                      }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ duration: 1, repeat: Infinity, repeatType: 'reverse' }}
                      className="absolute w-2 h-2 bg-emerald-400 rounded-full blur-sm"
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="text-center space-y-4 px-4 h-32 relative z-10">
            <h2 className={cn(
              "text-2xl font-bold tracking-tight transition-colors",
              status === 'listening' ? "text-indigo-400" : 
              status === 'speaking' ? "text-emerald-400" : "text-white"
            )}>
              {status === 'connecting' ? 'Connecting...' :
               status === 'listening' ? 'Listening...' :
               status === 'speaking' ? assistantName + ' is speaking' : 
               status === 'error' ? 'Connection Error' : 
               status === 'idle' ? 'Voice Conversation' : 'Ready'}
            </h2>

            {status === 'idle' && (
              <div className="space-y-6">
                <p className="text-white/60 text-sm max-w-xs mx-auto">
                  Talk to ScholarSync Assistant in real-time. We'll need access to your microphone.
                </p>
                <button 
                  onClick={() => startSession()}
                  className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-full text-sm font-bold uppercase tracking-widest transition-all shadow-xl shadow-indigo-500/25 flex items-center gap-2 mx-auto"
                >
                  <Mic className="w-4 h-4" /> Start Conversation
                </button>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4">
                <p className="text-red-400 text-sm font-medium max-w-xs mx-auto animate-pulse">
                  {errorMessage || 'Failed to connect. Make sure your microphone is enabled and your network is stable.'}
                </p>
                <button 
                  onClick={() => startSession()}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-full text-xs font-bold uppercase tracking-widest transition-all"
                >
                  Try Again
                </button>
              </div>
            )}
            
            <div className="min-h-[60px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                {transcription && (
                  <motion.p 
                    key="user"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-white/60 text-lg font-medium italic"
                  >
                    "{transcription}"
                  </motion.p>
                )}
                {status === 'speaking' && modelTranscription && (
                   <motion.p 
                     key="model"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     className="text-white text-xl font-bold max-w-sm"
                   >
                     {modelTranscription}
                   </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={cn(
                "p-6 rounded-full transition-all border-2",
                isMuted 
                  ? "bg-red-500/20 border-red-500 text-red-500" 
                  : "bg-white/5 border-white/10 text-white hover:bg-white/10"
              )}
            >
              {isMuted ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shadow-xl">
               <Sparkles className={cn(
                 "w-10 h-10 transition-colors",
                 status === 'speaking' ? "text-emerald-400" : "text-white/40"
               )} />
            </div>
          </div>

          <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">
            Tap the X to return to text mode
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
