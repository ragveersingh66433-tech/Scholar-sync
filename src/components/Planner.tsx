import { useState, useEffect } from 'react';
import { Plus, Clock, Trash2, Calendar, Target, Bell, BellOff, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task } from '../types';
import { cn } from '../lib/utils';

export function Planner() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', dueDate: '', priority: 'medium' as const, reminder: true });

  useEffect(() => {
    const saved = localStorage.getItem('study_tasks');
    if (saved) setTasks(JSON.parse(saved));
  }, []);

  const saveTasks = (updated: Task[]) => {
    setTasks(updated);
    localStorage.setItem('study_tasks', JSON.stringify(updated));
  };

  const addTask = () => {
    if (!newTask.title) return;
    const task: Task = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      title: newTask.title,
      dueDate: newTask.dueDate || new Date().toISOString().split('T')[0],
      completed: false,
      priority: newTask.priority,
      reminder: newTask.reminder
    };
    saveTasks([task, ...tasks]);
    setNewTask({ title: '', dueDate: '', priority: 'medium', reminder: true });
    setIsAdding(false);
  };

  const toggleTask = (id: string) => {
    saveTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    saveTasks(tasks.filter(t => t.id !== id));
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Study Planner</h2>
            <BookOpen className="w-6 h-6 text-indigo-600" />
          </div>
          <p className="text-sm text-gray-500">Organize your sessions and deadlines.</p>
        </div>
        <button 
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
        >
          <Plus className={cn("w-4 h-4 transition-transform", isAdding && "rotate-45")} />
          {isAdding ? 'Cancel' : 'Add Task'}
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4"
          >
            <div className="space-y-1">
              <div className="flex justify-between items-end ml-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Write something...</label>
                <span className={cn(
                  "text-[10px] font-bold",
                  newTask.title.length >= 50 ? "text-red-500" : "text-gray-400"
                )}>
                  {newTask.title.length}/50
                </span>
              </div>
              <input 
                placeholder="Ex: Study Physics Chapter 3..." 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={newTask.title}
                maxLength={50}
                onChange={e => setNewTask({...newTask, title: e.target.value})}
              />
            </div>
            <div className="flex gap-4">
              <div className="flex-[2] space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Due Date</label>
                <input 
                  type="date" 
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newTask.dueDate}
                  onChange={e => setNewTask({...newTask, dueDate: e.target.value})}
                />
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Reminder</label>
                <button
                  type="button"
                  onClick={() => setNewTask({...newTask, reminder: !newTask.reminder})}
                  className={cn(
                    "w-full flex items-center justify-center p-2 rounded-xl border transition-all",
                    newTask.reminder ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-gray-50 border-gray-100 text-gray-400"
                  )}
                >
                  {newTask.reminder ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                </button>
              </div>
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Priority</label>
              <select 
                className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newTask.priority}
                onChange={e => setNewTask({...newTask, priority: e.target.value as any})}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <button 
              type="button"
              onClick={addTask}
              disabled={!newTask.title}
              className="w-full py-3 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create Study Goal
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {sortedTasks.length === 0 ? (
          <div className="py-20 bg-indigo-50/50 rounded-3xl border border-dashed border-indigo-200 flex flex-col items-center gap-4 text-indigo-400">
            <Target className="w-12 h-12 opacity-20" />
            <p className="font-semibold text-center">No tasks scheduled.<br/><span className="text-xs font-normal">Add a goal to keep your studies on track.</span></p>
          </div>
        ) : (
          sortedTasks.map(task => (
            <motion.div 
              layout
              key={task.id}
              className="group flex items-center gap-4 p-4 rounded-2xl border bg-white border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all"
            >
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-gray-900 truncate">
                  {task.title}
                </h4>
                <div className="flex items-center gap-3 mt-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <Calendar className="w-3 h-3" />
                    {new Date(task.dueDate).toLocaleDateString()}
                  </div>
                  {task.reminder && (
                    <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 uppercase tracking-wider">
                      <Bell className="w-3 h-3" />
                      Remind
                    </div>
                  )}
                  <span className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider",
                    task.priority === 'high' ? "bg-red-50 text-red-500" : 
                    task.priority === 'medium' ? "bg-amber-50 text-amber-500" : 
                    "bg-blue-50 text-blue-500"
                  )}>
                    {task.priority}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => deleteTask(task.id)}
                className="p-2 text-gray-400 hover:text-red-500 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
