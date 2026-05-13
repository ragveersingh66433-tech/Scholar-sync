/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Camera, BookOpen, Clock, Settings, GraduationCap, Search as SearchIcon, Calendar, Folder, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Resources } from './components/Resources';
import { Assistant } from './components/Assistant';
import { Planner } from './components/Planner';
import { SettingsDrawer } from './components/SettingsDrawer';
import { useChat, ChatProvider } from './context/ChatContext';
import { cn } from './lib/utils';

type Tab = 'assistant' | 'planner' | 'resources';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('assistant');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <ChatProvider>
      <AppContent activeTab={activeTab} setActiveTab={setActiveTab} isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
    </ChatProvider>
  );
}

function AppContent({ activeTab, setActiveTab, isMenuOpen, setIsMenuOpen }: { 
  activeTab: Tab; 
  setActiveTab: (t: Tab) => void; 
  isMenuOpen: boolean; 
  setIsMenuOpen: (b: boolean) => void;
}) {
  const { isTyping } = useChat();

  return (
    <div className={cn(
      "h-screen bg-[#F5F5FA] text-[#1A1A1A] font-sans selection:bg-indigo-100 flex flex-col overflow-hidden",
      activeTab === 'assistant' ? "bg-white" : "bg-[#F5F5FA]"
    )}>
      {/* Header - Hidden on Assistant tab for full screen feel */}
      <AnimatePresence>
        {activeTab !== 'assistant' && (
          <motion.header 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200"
          >
            <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h1 className="text-lg font-bold tracking-tight text-gray-900">ScholarSync</h1>
              </div>
              <button 
                onClick={() => setIsMenuOpen(true)}
                className="p-2 text-gray-400 hover:text-indigo-600 rounded-lg transition-colors"
                aria-label="Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      <SettingsDrawer isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      {/* Main Content Area */}
      <main className={cn(
        "flex-1 overflow-hidden relative",
        activeTab !== 'assistant' && "max-w-4xl mx-auto w-full"
      )}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            {activeTab === 'assistant' && <Assistant />}
            {activeTab === 'planner' && (
              <div className="h-full overflow-y-auto px-4 pt-4 pb-24">
                <Planner />
              </div>
            )}
            {activeTab === 'resources' && (
              <div className="h-full overflow-y-auto px-4 pt-4 pb-24">
                <Resources />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Modern Bottom Navigation */}
      <nav className="bg-white/90 backdrop-blur-xl border-t border-gray-100 px-6 py-3 flex items-center justify-around z-50 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <NavButton 
          active={activeTab === 'resources'} 
          onClick={() => setActiveTab('resources')}
          icon={<Folder className="w-6 h-6" />}
          label="Study Hub 📚"
        />
        <NavButton 
          active={activeTab === 'assistant'} 
          onClick={() => setActiveTab('assistant')}
          icon={
            <div className="relative">
              <div className={cn(
                "p-3 rounded-2xl transition-all duration-300",
                activeTab === 'assistant' ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" : "text-gray-400"
              )}>
                <SearchIcon className="w-6 h-6" />
              </div>
              {isTyping && activeTab !== 'assistant' && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
              )}
            </div>
          }
          label="AI Chat"
          isCenter
        />
        <NavButton 
          active={activeTab === 'planner'} 
          onClick={() => setActiveTab('planner')}
          icon={<Calendar className="w-6 h-6" />}
          label="Study Planner 📚"
        />
      </nav>
    </div>
  );
}

function NavButton({ 
  active, 
  onClick, 
  icon, 
  label,
  isCenter = false
}: { 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode;
  label: string;
  isCenter?: boolean;
}) {
  if (isCenter) {
    return (
      <button
        onClick={onClick}
        className="flex flex-col items-center gap-1 -mt-8 px-2"
      >
        {icon}
        <span className={cn(
          "text-[10px] font-bold uppercase tracking-wider transition-colors",
          active ? "text-indigo-600" : "text-gray-400"
        )}>
          {label}
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all",
        active ? "text-indigo-600" : "text-gray-400 hover:text-gray-600"
      )}
    >
      <div className={cn(
        "p-1 rounded-lg transition-colors",
        active ? "bg-indigo-50" : "bg-transparent"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">
        {label}
      </span>
    </button>
  );
}

