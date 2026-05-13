import { useState, useEffect, useRef } from 'react';
import { FolderPlus, FileText, FunctionSquare, Trash2, Search, Plus, ArrowRight, BookOpen, Clock, ChevronRight, Image as ImageIcon, Camera, X, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Formula, Note } from '../types';
import { cn } from '../lib/utils';

export function Resources() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [activeTab, setActiveTab] = useState<'notes' | 'formulas'>('notes');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const [noteImage, setNoteImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [noteForm, setNoteForm] = useState({ title: '', content: '', topic: '' });
  const [formulaForm, setFormulaForm] = useState({ title: '', expression: '', description: '', category: '' });

  useEffect(() => {
    const savedNotes = localStorage.getItem('study_notes');
    const savedFormulas = localStorage.getItem('study_formulas');
    if (savedNotes) setNotes(JSON.parse(savedNotes));
    if (savedFormulas) setFormulas(JSON.parse(savedFormulas));
  }, []);

  const saveNotes = (n: Note[]) => {
    setNotes(n);
    localStorage.setItem('study_notes', JSON.stringify(n));
  };

  const saveFormulas = (f: Formula[]) => {
    setFormulas(f);
    localStorage.setItem('study_formulas', JSON.stringify(f));
  };

  const addNote = () => {
    if (!noteForm.title && !noteForm.content && !noteImage) return;
    
    const formattedTitle = noteForm.title || (noteImage ? `Photo Note - ${new Date().toLocaleTimeString()}` : `Quick Note - ${new Date().toLocaleTimeString()}`);
    
    const newNote: Note = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      title: formattedTitle,
      content: noteForm.content || (noteImage ? "Photo analysis note" : ""),
      topic: noteForm.topic || 'General',
      image: noteImage || undefined,
      createdAt: Date.now()
    };
    saveNotes([newNote, ...notes]);
    setNoteForm({ title: '', content: '', topic: '' });
    setNoteImage(null);
    setIsAdding(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNoteImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addFormula = () => {
    if (!formulaForm.title) return;
    const newFormula: Formula = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      ...formulaForm,
      category: formulaForm.category || 'General'
    };
    saveFormulas([newFormula, ...formulas]);
    setFormulaForm({ title: '', expression: '', description: '', category: '' });
    setIsAdding(false);
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(search.toLowerCase()) || 
    n.content.toLowerCase().includes(search.toLowerCase())
  );

  const filteredFormulas = formulas.filter(f => 
    f.title.toLowerCase().includes(search.toLowerCase()) || 
    f.expression.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Study Hub</h2>
          <BookOpen className="w-6 h-6 text-indigo-600" />
        </div>
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
          <button 
            onClick={() => setActiveTab('notes')}
            className={cn(
              "px-4 py-1.5 rounded-lg text-sm font-bold transition-all",
              activeTab === 'notes' ? "bg-indigo-600 text-white" : "text-gray-500 hover:text-gray-800"
            )}
          >
            Notes
          </button>
          <button 
            onClick={() => setActiveTab('formulas')}
            className={cn(
              "px-4 py-1.5 rounded-lg text-sm font-bold transition-all",
              activeTab === 'formulas' ? "bg-indigo-600 text-white" : "text-gray-500 hover:text-gray-800"
            )}
          >
            Formulas
          </button>
        </div>
      </div>

      <div className="relative group">
        <input 
          type="text" 
          placeholder={`Search your ${activeTab}...`}
          className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-2xl focus:border-indigo-500 outline-none shadow-sm transition-all text-sm font-medium"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
      </div>

      <div className="flex gap-4">
         <button 
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="flex-1 py-4 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center gap-2 font-bold hover:bg-indigo-100 transition-all shadow-sm"
         >
            <Plus className={cn("w-5 h-5 transition-transform", isAdding && "rotate-45")} />
            {isAdding ? 'Cancel' : `Add ${activeTab === 'notes' ? 'Note' : 'Formula'}`}
         </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4"
          >
            {activeTab === 'notes' ? (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Note Title</label>
                  <input 
                    placeholder="e.g. Newton's Laws" 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                    value={noteForm.title}
                    onChange={e => setNoteForm({...noteForm, title: e.target.value})}
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Topic</label>
                  <input 
                    placeholder="e.g. Physics" 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={noteForm.topic}
                    onChange={e => setNoteForm({...noteForm, topic: e.target.value})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Content</label>
                  <textarea 
                    placeholder="Write your note here..." 
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                    value={noteForm.content}
                    onChange={e => setNoteForm({...noteForm, content: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Attachments</label>
                  {!noteImage ? (
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-4 border-2 border-dashed border-gray-100 rounded-2xl flex flex-col items-center gap-2 text-gray-400 hover:text-indigo-600 hover:border-indigo-100 hover:bg-indigo-50 transition-all"
                    >
                      <Camera className="w-5 h-5" />
                      <span className="text-xs font-semibold">Add Image Note</span>
                    </button>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden aspect-video bg-gray-50 border border-gray-100">
                      <img src={noteImage} alt="Preview" className="w-full h-full object-contain" />
                      <button 
                        type="button"
                        onClick={() => setNoteImage(null)}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 backdrop-blur-md transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    className="hidden" 
                    accept="image/*" 
                  />
                </div>

                <button 
                  type="submit"
                  disabled={!noteForm.title && !noteForm.content && !noteImage}
                  className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Note
                </button>
              </form>
            ) : (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  addFormula();
                }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Formula Name</label>
                  <input 
                    placeholder="e.g. Quadratic Formula" 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                    value={formulaForm.title}
                    onChange={e => setFormulaForm({...formulaForm, title: e.target.value})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Expression</label>
                  <input 
                    placeholder="e.g. x = (-b ± √(b² - 4ac)) / 2a" 
                    className="w-full px-4 py-3 bg-indigo-50 border-2 border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-center text-lg"
                    value={formulaForm.expression}
                    onChange={e => setFormulaForm({...formulaForm, expression: e.target.value})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Category</label>
                  <input 
                    placeholder="e.g. Mathematics" 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formulaForm.category}
                    onChange={e => setFormulaForm({...formulaForm, category: e.target.value})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Description</label>
                  <textarea 
                    placeholder="What does this formula calculate?" 
                    rows={2}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                    value={formulaForm.description}
                    onChange={e => setFormulaForm({...formulaForm, description: e.target.value})}
                  />
                </div>

                <button 
                  type="submit"
                  disabled={!formulaForm.title}
                  className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add to Bank
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {activeTab === 'notes' ? (
          filteredNotes.length === 0 ? (
            <div className="col-span-full py-20 bg-gray-50 rounded-3xl flex flex-col items-center gap-3 text-gray-400">
               <FileText className="w-12 h-12 opacity-10" />
               <p className="font-bold">No notes found.</p>
            </div>
          ) : (
            filteredNotes.map(note => (
              <div 
                key={note.id} 
                className="p-6 bg-white rounded-3xl border border-gray-100 hover:border-indigo-200 transition-all group cursor-pointer"
                onClick={() => setSelectedNote(note)}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-bold py-1 px-2.5 bg-indigo-50 text-indigo-600 rounded-full uppercase tracking-wider">{note.topic}</span>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        saveNotes(notes.filter(n => n.id !== note.id));
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronRight className="w-4 h-4 text-gray-300 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
                
                <h4 className="font-bold text-gray-900 mb-1">{note.title}</h4>
                <p className="text-xs text-gray-400 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(note.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )
        ) : (
          filteredFormulas.length === 0 ? (
            <div className="col-span-full py-20 bg-gray-50 rounded-3xl flex flex-col items-center gap-3 text-gray-400">
               <FunctionSquare className="w-12 h-12 opacity-10" />
               <p className="font-bold">No formulas in current view.</p>
            </div>
          ) : (
            filteredFormulas.map(formula => (
              <div key={formula.id} className="p-6 bg-white rounded-3xl border border-gray-200 flex flex-col justify-between group hover:shadow-lg transition-all">
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold py-1 px-2 bg-emerald-50 text-emerald-600 rounded-md uppercase tracking-wider">{formula.category}</span>
                    <button 
                      onClick={() => saveFormulas(formulas.filter(f => f.id !== formula.id))}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="py-6 px-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex items-center justify-center">
                    <code className="text-2xl font-serif text-indigo-700">{formula.expression}</code>
                  </div>
                  <h4 className="font-bold text-gray-900">{formula.title}</h4>
                  <p className="text-xs text-gray-500 leading-relaxed">{formula.description}</p>
                </div>
              </div>
            ))
          )
        )}
      </div>

      {/* Note Detail View Overlay - "Another Page Interface" */}
      <AnimatePresence>
        {selectedNote && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed inset-0 z-[60] bg-white flex flex-col"
          >
            {/* Header / Navigation Back */}
            <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-md">
              <button 
                onClick={() => setSelectedNote(null)}
                className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 rounded-xl transition-all group"
              >
                <ArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-indigo-600 transition-colors" />
                <span className="font-bold text-sm text-gray-600 group-hover:text-gray-900">Back to Hub</span>
              </button>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black py-2 px-4 bg-indigo-50 text-indigo-700 rounded-full uppercase tracking-widest border border-indigo-100/50">
                  {selectedNote.topic}
                </span>
                <button 
                  onClick={() => {
                    saveNotes(notes.filter(n => n.id !== selectedNote.id));
                    setSelectedNote(null);
                  }}
                  className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                  title="Delete Note"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Note Content */}
            <div className="flex-1 overflow-y-auto max-w-3xl mx-auto w-full px-6 py-10 sm:py-16">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 className="text-3xl sm:text-4xl font-black text-gray-900 leading-tight">
                    {selectedNote.title}
                  </h1>
                  <div className="flex items-center gap-3 text-xs font-bold text-gray-400">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Saved {new Date(selectedNote.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {selectedNote.image && (
                  <div className="rounded-[2.5rem] overflow-hidden border border-gray-100 bg-gray-50 shadow-sm">
                    <img 
                      src={selectedNote.image} 
                      alt={selectedNote.title} 
                      className="w-full h-auto object-contain max-h-[600px] hover:scale-[1.02] transition-transform duration-500" 
                    />
                  </div>
                )}

                <div className="prose prose-indigo prose-lg max-w-none">
                  <p className="text-gray-600 text-lg sm:text-xl leading-relaxed font-medium whitespace-pre-wrap">
                    {selectedNote.content}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
