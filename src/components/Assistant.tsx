import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Loader2, Link as LinkIcon, User, Bot, Sparkles, ArrowUpRight, History as HistoryIcon, Trash2, Camera, Image as ImageIcon, X, RefreshCcw, Plus, Pencil, Clock, Mic } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { useChat } from '../context/ChatContext';
import { cn } from '../lib/utils';
import { ChatHistory } from '../types';
import { VoiceAssistant } from './VoiceAssistant';

export function Assistant() {
  const { 
    messages, 
    history, 
    isTyping, 
    chatbotName, 
    setChatbotName, 
    sendMessage, 
    clearChat, 
    clearHistory,
    deleteHistoryItem,
    deleteMultipleHistoryItems
  } = useChat();
  const [isEditingName, setIsEditingName] = useState(false);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [viewHistory, setViewHistory] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<ChatHistory | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, selectedImage]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      alert("Could not access camera.");
    }
  };

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraActive(false);
    }
  }, []);

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      setSelectedImage(canvas.toDataURL('image/jpeg'));
      stopCamera();
      setShowAttachmentMenu(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setShowAttachmentMenu(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !selectedImage) || isTyping) return;

    const currentInput = input.trim() || (selectedImage ? "Please analyze this image." : "");
    const currentImage = selectedImage;

    setInput('');
    setSelectedImage(null);
    
    await sendMessage(currentInput, currentImage || undefined);
  };

  return (
    <div className="flex flex-col h-full bg-white overflow-hidden relative">
      {/* Chat Header */}
      <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <Bot className="w-6 h-6" />
          </div>
          <div className="flex items-center gap-2">
            <div>
              {isEditingName ? (
                <input 
                  autoFocus
                  className="font-bold text-base text-gray-900 bg-transparent border-b-2 border-indigo-500 outline-none w-[140px]"
                  value={chatbotName}
                  onChange={(e) => setChatbotName(e.target.value)}
                  onBlur={() => setIsEditingName(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setIsEditingName(false);
                    }
                  }}
                />
              ) : (
                <h3 className="font-bold text-base text-gray-900 leading-none">
                  {chatbotName}
                </h3>
              )}
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Helper</span>
              </div>
            </div>
            {!isEditingName && (
              <button 
                onClick={() => setIsEditingName(true)}
                className="p-1.5 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                title="Change Name"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setViewHistory(true)}
            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
            title="Search History"
          >
            <HistoryIcon className="w-5 h-5" />
          </button>
          <button 
            onClick={clearChat}
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
            title="Clear Session"
          >
            <RefreshCcw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-8 sm:px-6 space-y-6 scroll-smooth bg-gray-50/30"
      >
        <div className="max-w-3xl mx-auto w-full space-y-6">
          <AnimatePresence initial={false}>
            {messages.length <= 1 && ( // Just welcome message or empty
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center py-20 text-center space-y-4"
              >
                <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900">How can I help you today?</h4>
                  <p className="text-sm text-gray-500 max-w-[240px] mx-auto mt-1">Ask me about your studies, solve problems, or analyze images. Your searches are saved in history.</p>
                </div>
              </motion.div>
            )}
            
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-3",
                  message.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center shadow-sm",
                  message.role === 'user' ? "bg-indigo-600 text-white" : "bg-white border border-gray-200 text-gray-500"
                )}>
                  {message.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={cn(
                  "space-y-2 max-w-[85%] sm:max-w-[75%]",
                  message.role === 'user' ? "items-end" : "items-start"
                )}>
                  {message.image && (
                    <div className="rounded-2xl overflow-hidden mb-2 border border-gray-100 shadow-sm transition-all hover:shadow-md bg-white p-1">
                      <img src={message.image} alt="User upload" className="w-full h-auto object-cover rounded-xl" />
                    </div>
                  )}
                  <div className={cn(
                    "p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
                    message.role === 'user' 
                      ? "bg-indigo-600 text-white rounded-tr-none" 
                      : "bg-white text-gray-800 rounded-tl-none border border-gray-100"
                  )}>
                    <div className={cn(
                      "prose prose-sm max-w-none",
                      message.role === 'user' ? "prose-invert text-white" : "prose-indigo"
                    )}>
                      <ReactMarkdown>{message.content}</ReactMarkdown>
                    </div>
                  </div>
                  
                  {message.sources && message.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {message.sources.map((source, i) => (
                        <a 
                          key={i}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-gray-200 rounded-lg text-[10px] font-semibold text-gray-500 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span className="max-w-[120px] truncate">{source.title}</span>
                          <ArrowUpRight className="w-3 h-3 opacity-30" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-400 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none flex items-center gap-3 shadow-sm border-b-2 border-b-indigo-500/20">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                  </div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Thinking...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Persistence History View */}
      <AnimatePresence>
        {viewHistory && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-0 z-50 bg-[#F5F5FA] flex flex-col"
          >
            <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between sticky top-0 z-10 font-sans">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    setViewHistory(false);
                    setSelectionMode(false);
                    setSelectedItems([]);
                  }}
                  className="p-2 text-gray-400 hover:text-indigo-600 rounded-xl transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
                <h3 className="font-bold text-gray-900">Search History</h3>
              </div>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button 
                    onClick={() => {
                      if (selectionMode) {
                        setSelectedItems([]);
                      }
                      setSelectionMode(!selectionMode);
                    }}
                    className={cn(
                      "text-xs font-bold px-3 py-1.5 rounded-lg transition-all",
                      selectionMode ? "bg-indigo-600 text-white" : "text-indigo-600 hover:bg-indigo-50"
                    )}
                  >
                    {selectionMode ? 'Cancel' : 'Select'}
                  </button>
                )}
                {selectionMode ? (
                  <button 
                    onClick={() => {
                      if (selectedItems.length > 0 && confirm(`Delete ${selectedItems.length} items?`)) {
                        deleteMultipleHistoryItems(selectedItems);
                        setSelectedItems([]);
                        setSelectionMode(false);
                      }
                    }}
                    disabled={selectedItems.length === 0}
                    className="p-2 text-red-500 hover:bg-red-50 disabled:opacity-30 rounded-xl transition-all"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                ) : (
                  <button 
                    onClick={clearHistory}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                    title="Clear All History"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
                  <HistoryIcon className="w-12 h-12 mb-4" />
                  <p className="font-bold">No history yet</p>
                </div>
              ) : (
                history.map(item => (
                  <motion.div 
                    layout
                    key={item.id}
                    onClick={() => {
                      if (selectionMode) {
                        setSelectedItems(prev => 
                          prev.includes(item.id) 
                            ? prev.filter(id => id !== item.id) 
                            : [...prev, item.id]
                        );
                      } else {
                        setSelectedHistory(item);
                      }
                    }}
                    className={cn(
                      "p-5 bg-white rounded-3xl border transition-all cursor-pointer group flex items-start gap-4",
                      selectionMode && selectedItems.includes(item.id) ? "border-indigo-500 bg-indigo-50/30 shadow-md" : "border-gray-100 hover:border-indigo-200"
                    )}
                  >
                    {selectionMode && (
                      <div className={cn(
                        "w-6 h-6 rounded-lg border-2 mt-1 flex-shrink-0 flex items-center justify-center transition-all",
                        selectedItems.includes(item.id) ? "bg-indigo-600 border-indigo-600" : "border-gray-200"
                      )}>
                        {selectedItems.includes(item.id) && <div className="w-2 h-2 bg-white rounded-full" />}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{new Date(item.timestamp).toLocaleString()}</span>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Delete this history item?')) {
                              deleteHistoryItem(item.id);
                            }
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          title="Delete Item"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      <h4 className="font-bold text-gray-900 truncate mb-1">{item.query}</h4>
                      <div className="text-xs text-gray-500 line-clamp-2 leading-relaxed opacity-60">
                        {item.answer}
                      </div>
                    </div>
                    {item.image && (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 bg-gray-50 border border-gray-100">
                        <img src={item.image} alt="Search" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Detail View */}
      <AnimatePresence>
        {selectedHistory && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 z-[60] bg-white flex flex-col"
          >
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white">
              <button 
                onClick={() => setSelectedHistory(null)}
                className="p-2 text-gray-400 hover:text-indigo-600 rounded-xl transition-all"
              >
                <X className="w-6 h-6" />
              </button>
              <h4 className="font-bold text-sm text-gray-400 uppercase tracking-widest">Search Detail</h4>
              <div className="w-10" />
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-10">
              <div className="max-w-2xl mx-auto space-y-10">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-widest">
                    <User className="w-4 h-4" />
                    Requested on {new Date(selectedHistory.timestamp).toLocaleDateString()}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
                    {selectedHistory.query}
                  </h2>
                </div>

                {selectedHistory.image && (
                  <div className="rounded-3xl overflow-hidden border border-gray-100 bg-gray-50 shadow-sm">
                    <img src={selectedHistory.image} alt="Attachment" className="w-full h-auto" />
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-emerald-500 font-bold text-xs uppercase tracking-widest">
                    <Bot className="w-4 h-4" />
                    ScholarSync Answer
                  </div>
                  <div className="prose prose-indigo prose-lg max-w-none text-gray-600 leading-relaxed font-medium">
                    <ReactMarkdown>{selectedHistory.answer}</ReactMarkdown>
                  </div>
                </div>

                {selectedHistory.sources && selectedHistory.sources.length > 0 && (
                  <div className="pt-10 border-t border-gray-100">
                    <h5 className="font-bold text-[10px] text-gray-400 uppercase tracking-widest mb-4">Learn More</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedHistory.sources.map((source, i) => (
                        <a 
                          key={i}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-indigo-200 transition-all group"
                        >
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                            <LinkIcon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 text-sm truncate">{source.title}</p>
                            <p className="text-[10px] text-gray-400 truncate">{source.uri}</p>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input area */}
      <div className="p-4 bg-white border-t border-gray-100 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto w-full space-y-4">
          <AnimatePresence>
            {selectedImage && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative w-28 h-28 rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-xl bg-white"
              >
                <img src={selectedImage} alt="Attachment" className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute top-1.5 right-1.5 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 backdrop-blur-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSend} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex flex-1 items-center gap-2 bg-gray-50 border border-gray-100 p-1.5 rounded-2xl focus-within:bg-white focus-within:border-indigo-200 focus-within:ring-4 focus-within:ring-indigo-50 transition-all">
              <div className="relative">
                <button 
                  type="button"
                  onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                  className={cn(
                    "p-2.5 rounded-xl transition-all",
                    showAttachmentMenu 
                      ? "bg-indigo-600 text-white rotate-45" 
                      : "text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                  )}
                >
                  <Plus className="w-5 h-5" />
                </button>

                <AnimatePresence>
                  {showAttachmentMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.9 }}
                      animate={{ opacity: 1, y: -12, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.9 }}
                      className="absolute bottom-full left-0 mb-2 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 min-w-[180px] z-[60]"
                    >
                      <button 
                        type="button"
                        onClick={() => {
                          startCamera();
                          setShowAttachmentMenu(false);
                        }}
                        className="w-full flex items-center gap-3 p-3 text-sm font-bold text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl transition-all text-left"
                      >
                        <div className="w-9 h-9 bg-indigo-50 rounded-lg flex items-center justify-center">
                          <Camera className="w-5 h-5" />
                        </div>
                        Camera
                      </button>
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center gap-3 p-3 text-sm font-bold text-gray-600 hover:bg-emerald-50 hover:text-emerald-600 rounded-xl transition-all text-left"
                      >
                        <div className="w-9 h-9 bg-emerald-50 rounded-lg flex items-center justify-center">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                        Photo Library
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={selectedImage ? "Add description..." : "Ask ScholarSync..."}
                className="flex-1 px-2 py-3 bg-transparent text-sm font-medium outline-none"
              />

              <button 
                type="button"
                onClick={() => setIsVoiceActive(true)}
                className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                title="Voice Conversation"
              >
                <Mic className="w-5 h-5" />
              </button>
              
              <button 
                type="submit"
                disabled={(!input.trim() && !selectedImage) || isTyping}
                className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:bg-gray-300 transition-all shadow-md active:scale-95"
              >
                {isTyping ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowUpRight className="w-5 h-5" />}
              </button>
            </div>
          </form>

          <p className="text-center text-[9px] text-gray-400 font-bold uppercase tracking-widest opacity-60">AI can make mistakes. Verify your homework.</p>
        </div>
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
        accept="image/*" 
      />

      <AnimatePresence>
        {isCameraActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black flex flex-col"
          >
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="flex-1 object-cover"
            />
            <div className="p-8 pb-12 flex justify-around items-center bg-gradient-to-t from-black/80 to-transparent">
              <button onClick={stopCamera} className="text-white font-bold text-sm bg-white/10 px-6 py-2 rounded-xl backdrop-blur-md">Cancel</button>
              <button 
                onClick={capturePhoto}
                className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center group"
              >
                <div className="w-16 h-16 rounded-full bg-white active:scale-90 transition-transform" />
              </button>
              <div className="w-24" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <VoiceAssistant 
        isOpen={isVoiceActive} 
        onClose={() => setIsVoiceActive(false)} 
        assistantName={chatbotName}
      />
    </div>
  );
}
