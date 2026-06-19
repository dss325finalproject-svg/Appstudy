import React, { useState, useEffect } from 'react';
import { usePlannerStore, PlannerTask } from '../lib/plannerStore';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { Sparkles, Check, ChevronLeft, ChevronRight, LayoutList, ExternalLink, Moon } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AppMiniCompanion() {
  const [isOpen, setIsOpen] = useState(false);
  const { timeline, tasks, toggleTask } = usePlannerStore();
  const dragControls = useDragControls();

  const [windowWidth, setWindowWidth] = useState(1200);
  const [windowHeight, setWindowHeight] = useState(800);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
      const handleResize = () => {
        setWindowWidth(window.innerWidth);
        setWindowHeight(window.innerHeight);
      };
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);
  
  // Get active/uncompleted tasks for current timeline, sorted by creation date
  const activeTasks = tasks
    .filter(t => t.timeline === timeline && !t.completed)
    .sort((a, b) => b.createdAt - a.createdAt);

  const completedTasksCount = tasks.filter(t => t.timeline === timeline && t.completed).length;
  const totalTasksCount = tasks.filter(t => t.timeline === timeline).length;
  const completionRatio = totalTasksCount > 0 ? completedTasksCount / totalTasksCount : 0;

  // Render top 3 incomplete tasks
  const displayTasks = activeTasks.slice(0, 3);

  // Trigger high-craft confetti burst on completion
  const celebrate = () => {
    confetti({
      particleCount: 40,
      spread: 50,
      origin: { x: 0.9, y: 0.5 },
      colors: ['#FFD1DC', '#C0F0E2', '#E8D7F9', '#FFF3B3']
    });
  };

  // Vibe theme styles for the widget panel
  const widgetThemes = {
    sprinkles: {
      accentColor: 'bg-emerald-400',
      textColor: 'text-emerald-950',
      panelBg: 'bg-emerald-50 border-emerald-200',
      tabBg: 'bg-[#A7F3D0]',
      hoverTab: 'hover:bg-emerald-300',
      checkboxColor: 'border-emerald-400 bg-emerald-50 text-white',
      badgeColor: 'bg-emerald-100 text-emerald-800'
    },
    star: {
      accentColor: 'bg-rose-400',
      textColor: 'text-rose-950',
      panelBg: 'bg-rose-50 border-rose-200',
      tabBg: 'bg-[#FECDD3]',
      hoverTab: 'hover:bg-rose-305',
      checkboxColor: 'border-rose-400 bg-rose-50 text-white',
      badgeColor: 'bg-rose-100 text-rose-800'
    },
    garden: {
      accentColor: 'bg-purple-400',
      textColor: 'text-purple-950',
      panelBg: 'bg-purple-50 border-purple-200',
      tabBg: 'bg-[#E9D5FF]',
      hoverTab: 'hover:bg-purple-305',
      checkboxColor: 'border-purple-400 bg-purple-50 text-white',
      badgeColor: 'bg-purple-100 text-purple-800'
    }
  };

  const activeTheme = widgetThemes[timeline];

  // Dispatches a CustomEvent to let App.tsx navigate to the Planner tab
  const handleOpenHub = () => {
    window.dispatchEvent(new CustomEvent('change_tab', { detail: 'planner' }));
    setIsOpen(false);
  };

  // Listen for escape clicks outside the panel to close it gently
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (isOpen && !target.closest('.mini-companion-container')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  return (
    <motion.div 
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0.1}
      dragConstraints={{ 
        left: -windowWidth + 280, 
        right: 0, 
        top: -windowHeight * 0.25, 
        bottom: windowHeight * 0.6 
      }}
      className="mini-companion-container fixed right-0 top-1/4 z-50 flex items-start select-none touch-none"
    >
      
      {/* Sticky Sliding Tab Bar component */}
      <motion.div
        className={`flex flex-col items-center justify-center py-3 px-2 rounded-l-3xl border-l-[3px] border-t-[3px] border-b-[3px] border-slate-300 shadow-xl gap-1.5 ${activeTheme.tabBg}`}
        layout
      >
        {/* Cute Drag Handle on top of tab */}
        <div 
          onPointerDown={(e) => {
            dragControls.start(e);
          }}
          className="w-full flex flex-col gap-0.5 items-center justify-center pb-2 cursor-grab active:cursor-grabbing hover:bg-black/10 rounded-t-xl py-1"
          title="Drag me to reposition!"
        >
          <div className="w-5 h-[2px] bg-slate-700/60 rounded-full" />
          <div className="w-5 h-[2px] bg-slate-700/60 rounded-full" />
          <div className="w-5 h-[2px] bg-slate-700/60 rounded-full" />
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex flex-col items-center gap-1.5 focus:outline-none rounded-lg py-1`}
        >
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ type: 'spring', damping: 12 }}
            className="text-slate-800"
          >
            {isOpen ? <ChevronRight className="w-5 h-5 shrink-0" /> : <ChevronLeft className="w-5 h-5 shrink-0" />}
          </motion.div>
          
          {/* Cute Vertical Text Label or Icons */}
          <span className="writing-mode-vertical text-[10px] font-black uppercase tracking-widest text-slate-800 flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 fill-slate-800 inline-block animate-pulse-slow mb-1" />
            {timeline === 'sprinkles' && 'Sprinkles'}
            {timeline === 'star' && 'stars'}
            {timeline === 'garden' && 'Garden'}
          </span>

          {/* Small count bubble indicator */}
          <div className="h-5 w-5 rounded-full bg-slate-900 border border-slate-650 flex items-center justify-center text-[10px] font-black text-white shadow-sm mt-1">
            {activeTasks.length}
          </div>
        </button>
      </motion.div>

      {/* Floating Slider Panel Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: 350, opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 350, opacity: 0.8 }}
            transition={{ type: 'spring', damping: 20, stiffness: 120 }}
            className={`w-72 p-5 rounded-l-[2rem] border-l-4 border-t-4 border-b-4 border-slate-300 shadow-2xl ${activeTheme.panelBg} flex flex-col gap-4 relative`}
          >
            {/* Header portion with Title and Status */}
            <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-2.5">
              <div>
                <h5 className="font-black text-sm text-slate-900 capitalize flex items-center gap-1">
                  {timeline === 'sprinkles' && '🧁 Daily Sprinkles'}
                  {timeline === 'star' && '⭐️ Daily Star Goals'}
                  {timeline === 'garden' && '🌸 Active Weekly'}
                </h5>
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                  Quick Desk Companion
                </span>
              </div>
              <button 
                onClick={handleOpenHub}
                title="Open main Hub"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-indigo-600 hover:bg-slate-50 shadow-sm flex items-center justify-center transition-all hover:scale-105"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* List of uncompleted top 3 tasks */}
            <div className="space-y-2.5 flex-1 max-h-60 overflow-y-auto pr-1">
              {displayTasks.length === 0 ? (
                <div className="bg-white/80 border-2 border-dashed border-slate-250 p-6 rounded-2xl text-center">
                  <p className="text-2xl">😴</p>
                  <p className="text-slate-800 font-extrabold text-xs mt-2">All caught up!</p>
                  <p className="text-slate-500 text-[10px] font-semibold mt-0.5">Time to relax ☁️</p>
                </div>
              ) : (
                displayTasks.map(task => (
                  <motion.div
                    key={task.id}
                    layoutId={task.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-205 shadow-sm hover:border-slate-350 transition-all cursor-default"
                  >
                    {/* Bouncy tick checkmark checkbox button */}
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id, celebrate)}
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center cursor-pointer shrink-0 transition-all ${
                        task.completed 
                          ? 'bg-emerald-400 border-emerald-500 text-white' 
                          : 'border-slate-300 hover:border-slate-400 bg-slate-50'
                      }`}
                    >
                      {task.completed && <Check className="w-4 h-4 text-white stroke-[3.5px]" />}
                    </button>
                    
                    <span className="text-[11px] font-extrabold text-slate-800 truncate flex-1 leading-snug" title={task.text}>
                      {task.text}
                    </span>
                  </motion.div>
                ))
              )}
            </div>

            {/* Progress status or additional footer link */}
            <div className="mt-1 bg-white/70 rounded-xl p-2.5 border border-slate-200 shadow-inner text-center">
              <div className="flex items-center justify-between text-[10px] font-black text-slate-600 mb-1.5 uppercase tracking-wide">
                <span>Vibe Progress</span>
                <span className={activeTheme.badgeColor + " px-1.5 py-0.5 rounded-md font-bold"}>
                  {completedTasksCount}/{totalTasksCount} done
                </span>
              </div>
              {/* Micro-Progress Bar inside Companion */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden flex">
                <motion.div 
                  className={`h-full ${activeTheme.accentColor} rounded-full`}
                  initial={{ width: 0 }}
                  animate={{ width: `${completionRatio * 100}%` }}
                  transition={{ type: 'spring', damping: 14 }}
                />
              </div>
              <p className="text-[9px] text-slate-500 font-bold mt-1.5 block hover:underline cursor-pointer" onClick={handleOpenHub}>
                Customize timelines in full hub ➡️
              </p>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
