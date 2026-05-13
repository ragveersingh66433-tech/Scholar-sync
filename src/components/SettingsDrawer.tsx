import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, GraduationCap, Camera, Save, LogOut, Trash2, MessageSquare, MapPin, School, Heart, Milestone, Type } from 'lucide-react';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';
import { useChat } from '../context/ChatContext';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const { 
    history: chatHistory, 
    deleteHistoryItem, 
    clearHistory, 
    deleteMultipleHistoryItems 
  } = useChat();
  const [chatSelectionMode, setChatSelectionMode] = useState(false);
  const [selectedChatItems, setSelectedChatItems] = useState<string[]>([]);
  const [profile, setProfile] = useState<UserProfile>({
    name: 'Student Name',
    age: 18,
    grade: 'Grade 12',
    class: 'A',
    school: 'Lincoln High School',
    favouriteSubject: 'Mathematics',
    livingCity: 'New York',
    bio: 'Determined student aiming for excellence.'
  });
  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedProfile = localStorage.getItem('user_profile');
    if (savedProfile) setProfile(JSON.parse(savedProfile));
  }, [isOpen]);

  const saveProfile = () => {
    localStorage.setItem('user_profile', JSON.stringify(profile));
    setIsEditing(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile({ ...profile, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
          />
          <motion.div 
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 bottom-0 w-full max-w-[320px] bg-white z-[101] shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Student Menu</h3>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {/* Profile Section */}
              <div className="p-6 space-y-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-full border-4 border-indigo-50 overflow-hidden bg-gray-100 shadow-inner">
                      {profile.avatar ? (
                        <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <User className="w-12 h-12" />
                        </div>
                      )}
                    </div>
                    {isEditing && (
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-0 right-0 p-2 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-all border-2 border-white"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleAvatarUpload} 
                      className="hidden" 
                      accept="image/*" 
                    />
                  </div>

                  <div className="space-y-1">
                    {isEditing ? (
                      <input 
                        className="text-lg font-bold text-gray-900 text-center bg-gray-50 border border-gray-100 rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-indigo-500"
                        value={profile.name}
                        onChange={e => setProfile({...profile, name: e.target.value})}
                      />
                    ) : (
                      <h4 className="text-lg font-bold text-gray-900">{profile.name}</h4>
                    )}
                    <div className="flex items-center justify-center gap-3 text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                      <div className="flex items-center gap-1">
                        <GraduationCap className="w-3 h-3 text-indigo-500" />
                        {profile.grade}
                      </div>
                      {profile.livingCity && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-indigo-500" />
                          {profile.livingCity}
                        </div>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={isEditing ? saveProfile : () => setIsEditing(true)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all",
                      isEditing ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600"
                    )}
                  >
                    {isEditing ? (
                      <><Save className="w-3 h-3" /> Save Changes</>
                    ) : (
                      'Edit Profile'
                    )}
                  </button>
                </div>

                {isEditing && (
                  <div className="space-y-4 pt-4 border-t border-gray-50">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                          <Milestone className="w-2.5 h-2.5" /> Age
                        </label>
                        <input 
                          type="number"
                          className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          value={profile.age || ''}
                          onChange={e => setProfile({...profile, age: parseInt(e.target.value) || undefined})}
                          placeholder="Age"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                          <GraduationCap className="w-2.5 h-2.5" /> Class
                        </label>
                        <input 
                          className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          value={profile.class || ''}
                          onChange={e => setProfile({...profile, class: e.target.value})}
                          placeholder="e.g. 12-A"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                        <GraduationCap className="w-2.5 h-2.5" /> Grade / Level
                      </label>
                      <input 
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={profile.grade}
                        onChange={e => setProfile({...profile, grade: e.target.value})}
                        placeholder="e.g. Grade 12"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                        <School className="w-2.5 h-2.5" /> School / College
                      </label>
                      <input 
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={profile.school}
                        onChange={e => setProfile({...profile, school: e.target.value})}
                        placeholder="e.g. Lincoln High School"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                        <Heart className="w-2.5 h-2.5" /> Favourite Subject
                      </label>
                      <input 
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={profile.favouriteSubject || ''}
                        onChange={e => setProfile({...profile, favouriteSubject: e.target.value})}
                        placeholder="e.g. Physics"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" /> Living City
                      </label>
                      <input 
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        value={profile.livingCity || ''}
                        onChange={e => setProfile({...profile, livingCity: e.target.value})}
                        placeholder="e.g. London"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1">
                        <Type className="w-2.5 h-2.5" /> Bio
                      </label>
                      <textarea 
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm min-h-[80px] resize-none"
                        value={profile.bio || ''}
                        onChange={e => setProfile({...profile, bio: e.target.value})}
                        placeholder="Tell us about your study goals..."
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-4 pt-6 border-t border-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-gray-900 text-sm">
                        <MessageSquare className="w-4 h-4 text-indigo-600" />
                        AI Search History
                      </div>
                      {chatHistory.length > 0 && (
                        <button 
                          onClick={() => {
                            if (chatSelectionMode) setSelectedChatItems([]);
                            setChatSelectionMode(!chatSelectionMode);
                          }}
                          className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest hover:underline"
                        >
                          {chatSelectionMode ? 'Cancel' : 'Select'}
                        </button>
                      )}
                    </div>
                    
                    {chatSelectionMode && selectedChatItems.length > 0 && (
                      <button 
                        onClick={() => {
                          if (confirm(`Delete ${selectedChatItems.length} selected items?`)) {
                            deleteMultipleHistoryItems(selectedChatItems);
                            setSelectedChatItems([]);
                            setChatSelectionMode(false);
                          }
                        }}
                        className="w-full py-2 bg-red-50 text-red-600 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-red-100 flex items-center justify-center gap-2"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete {selectedChatItems.length} Selected
                      </button>
                    )}

                    <div className="space-y-3">
                      {chatHistory.length === 0 ? (
                        <p className="text-[10px] text-gray-400 text-center py-4 bg-gray-50 rounded-xl border border-dashed border-gray-100">No searches yet</p>
                      ) : (
                        chatHistory.slice(0, 5).map(item => (
                          <div 
                            key={item.id} 
                            onClick={() => {
                              if (chatSelectionMode) {
                                setSelectedChatItems(prev => 
                                  prev.includes(item.id) ? prev.filter(id => id !== item.id) : [...prev, item.id]
                                );
                              }
                            }}
                            className={cn(
                              "p-3 bg-white border rounded-xl shadow-sm space-y-1 group relative transition-all cursor-pointer",
                              chatSelectionMode && selectedChatItems.includes(item.id) ? "border-indigo-500 bg-indigo-50/30" : "border-gray-100"
                            )}
                          >
                            <div className="flex items-center justify-between">
                               <div className="flex items-center gap-2">
                                 {chatSelectionMode && (
                                   <div className={cn(
                                     "w-3 h-3 rounded-full border flex items-center justify-center",
                                     selectedChatItems.includes(item.id) ? "bg-indigo-600 border-indigo-600 shadow-sm" : "border-indigo-200"
                                   )}>
                                     {selectedChatItems.includes(item.id) && <div className="w-1 h-1 bg-white rounded-full" />}
                                   </div>
                                 )}
                                 <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{new Date(item.timestamp).toLocaleDateString()}</p>
                               </div>
                             <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if(confirm('Delete this search info?')) {
                                    deleteHistoryItem(item.id);
                                  }
                                }}
                                className="text-gray-400 hover:text-red-500 transition-all p-1.5 hover:bg-red-50 rounded-lg"
                                title="Delete"
                             >
                                <Trash2 className="w-4 h-4" />
                             </button>
                            </div>
                            <h5 className="text-xs font-bold text-gray-800 truncate pr-6">{item.query}</h5>
                            <p className="text-[10px] text-gray-500 line-clamp-1 opacity-60">{item.answer}</p>
                          </div>
                        ))
                      )}
                      {chatHistory.length > 5 && (
                         <p className="text-[10px] text-center text-indigo-600 font-bold py-1">Manage all in Chat tab</p>
                      )}
                    </div>
                  </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-50 space-y-2">
              <button 
                onClick={clearHistory}
                className="w-full flex items-center justify-center gap-2 py-3 text-gray-500 hover:bg-gray-50 rounded-2xl transition-all font-bold text-sm"
              >
                <Trash2 className="w-4 h-4" />
                Clear Chat History
              </button>
              <button 
                onClick={() => {
                  if(confirm('Clear all study data?')) {
                    localStorage.clear();
                    window.location.reload();
                  }
                }}
                className="w-full flex items-center justify-center gap-2 py-3 text-red-500 hover:bg-red-50 rounded-2xl transition-all font-bold text-sm"
              >
                <LogOut className="w-4 h-4" />
                Reset Data
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
