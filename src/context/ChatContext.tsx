import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ChatMessage, ChatHistory } from '../types';
import { chatWithAIStream } from '../services/gemini';

interface ChatContextType {
  messages: ChatMessage[];
  history: ChatHistory[];
  isTyping: boolean;
  chatbotName: string;
  setChatbotName: (name: string) => void;
  sendMessage: (content: string, image?: string) => Promise<void>;
  clearChat: () => void;
  clearHistory: () => void;
  deleteHistoryItem: (id: string) => void;
  deleteMultipleHistoryItems: (ids: string[]) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<ChatHistory[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [chatbotName, setChatbotNameState] = useState('Scholar Assistant');

  useEffect(() => {
    const savedName = localStorage.getItem('chatbot_name');
    if (savedName) setChatbotNameState(savedName);

    const savedHistory = localStorage.getItem('scholar_chat_history_v2');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    // Messages are now session-based, clear on refresh/close
    // Initialize with welcome message
    const welcome: ChatMessage = {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I'm your ${savedName || 'Scholar Assistant'}. You can ask me anything, or share a photo of a problem you're stuck on. How can I help today?`,
      timestamp: Date.now()
    };
    setMessages([welcome]);
  }, []);

  const setChatbotName = (name: string) => {
    setChatbotNameState(name);
    localStorage.setItem('chatbot_name', name);
  };

  const sendMessage = async (content: string, image?: string) => {
    if (isTyping) return;

    const userMessage: ChatMessage = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      role: 'user',
      content,
      image,
      timestamp: Date.now()
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsTyping(true);

    const assistantId = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11);
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      const chatContextHistory = messages
        .filter(m => m.id !== 'welcome')
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user' as 'user' | 'model',
          parts: [{ text: m.content }]
        }))
        .slice(-6);

      let fullContent = '';
      let allSources: { title: string; uri: string }[] = [];

      const stream = chatWithAIStream(
        chatContextHistory, 
        content, 
        image ? { data: image, mimeType: 'image/jpeg' } : undefined,
        chatbotName
      );

      for await (const chunk of stream) {
        if (chunk.isFinishing) break;
        
        fullContent += chunk.text;
        allSources = [...allSources, ...chunk.sources];
        
        const uniqueSources = Array.from(new Set(allSources.map(s => s.uri)))
          .map(uri => allSources.find(s => s.uri === uri)!);

        setMessages(prev => prev.map(m => 
          m.id === assistantId 
            ? { ...m, content: fullContent, sources: uniqueSources } 
            : m
        ));
      }

      // Add to persistent history after successful stream
      const historyItem: ChatHistory = {
        id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
        query: content,
        answer: fullContent,
        timestamp: Date.now(),
        image,
        sources: Array.from(new Set(allSources.map(s => s.uri)))
          .map(uri => allSources.find(s => s.uri === uri)!)
      };
      
      setHistory(prev => {
        const updated = [historyItem, ...prev];
        if (updated.length >= 7) {
          localStorage.setItem('scholar_chat_history_v2', JSON.stringify([]));
          return [];
        }
        localStorage.setItem('scholar_chat_history_v2', JSON.stringify(updated));
        return updated;
      });
      
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
        role: 'assistant',
        content: "Sorry, I ran into an error. Could you try again?",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev.filter(m => m.id !== assistantId), errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = () => {
    const welcome: ChatMessage = {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I'm your ${chatbotName}. I can help you understand complex topics, solve problems, or just answer your questions using real-time information. What are we studying today?`,
      timestamp: Date.now()
    };
    setMessages([welcome]);
  };

  const clearHistory = () => {
    if (confirm('Permanently delete search history?')) {
      setHistory([]);
      localStorage.setItem('scholar_chat_history_v2', JSON.stringify([]));
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      localStorage.setItem('scholar_chat_history_v2', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteMultipleHistoryItems = (ids: string[]) => {
    setHistory(prev => {
      const updated = prev.filter(item => !ids.includes(item.id));
      localStorage.setItem('scholar_chat_history_v2', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <ChatContext.Provider value={{ 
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
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
