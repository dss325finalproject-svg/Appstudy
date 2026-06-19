import React, { useState } from 'react';
import { usePlannerStore, TimelineType, PlannerTask } from '../lib/plannerStore';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trash2, Plus, Calendar, Smile, BadgeCheck, Star, Sparkle, Compass, HelpCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AppPlannerHub() {
  const { timeline, tasks, setTimeline, addTask, toggleTask, deleteTask, clearTasks } = usePlannerStore();
  const [taskInput, setTaskInput] = useState('');

  // Get tasks only for currently selected timeline
  const currentTimelineTasks = tasks.filter(t => t.timeline === timeline);
  const completedCount = currentTimelineTasks.filter(t => t.completed).length;
  const totalCount = currentTimelineTasks.length;
  const progressRatio = totalCount > 0 ? completedCount / totalCount : 0;

  // Handle task submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) return;

    if (timeline === 'star' && currentTimelineTasks.length >= 3) {
      alert("Only 3 stars can shine today! Try finishing one first 🌟");
      return;
    }

    const success = addTask(taskInput);
    if (success) {
      setTaskInput('');
    }
  };

  // Trigger high-craft confetti burst when checking off a task!
  const celebrate = () => {
    // Left side pastel burst
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { x: 0.1, y: 0.8 },
      colors: ['#FFD1DC', '#C0F0E2', '#E8D7F9', '#FFF3B3']
    });
    // Right side pastel burst
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { x: 0.9, y: 0.8 },
      colors: ['#FFD1DC', '#C0F0E2', '#E8D7F9', '#FFF3B3']
    });
  };

  // Color theme class map for timeline cards
  const themeStyles = {
    sprinkles: {
      bg: 'bg-emerald-50/50',
      border: 'border-emerald-200',
      text: 'text-emerald-800',
      accent: 'bg-emerald-400 text-white',
      badge: 'bg-emerald-100 text-emerald-850',
      inputFocus: 'focus:border-emerald-400 focus:ring-emerald-200'
    },
    star: {
      bg: 'bg-rose-50/50',
      border: 'border-rose-200',
      text: 'text-rose-800',
      accent: 'bg-rose-400 text-white',
      badge: 'bg-rose-100 text-rose-850',
      inputFocus: 'focus:border-rose-400 focus:ring-rose-200'
    },
    garden: {
      bg: 'bg-purple-50/50',
      border: 'border-purple-200',
      text: 'text-purple-800',
      accent: 'bg-purple-400 text-white',
      badge: 'bg-purple-100 text-purple-850',
      inputFocus: 'focus:border-purple-400 focus:ring-purple-200'
    }
  };

  const currentTheme = themeStyles[timeline];

  // Render the SVG garden growth companion
  const renderGrowthCompanion = () => {
    let scaleY = 1;
    let bloomColor = '#A78BFA'; // Lavender default
    let faceExpression = 'neutral';
    let label = 'Tiny seed is cozy underground ☁️';

    if (progressRatio === 0) {
      faceExpression = 'sleepy';
      label = 'Tiny seed is cozy underground ☁️';
    } else if (progressRatio > 0 && progressRatio < 0.5) {
      faceExpression = 'curious';
      label = 'Sprouting cute green leaves! 🌱';
    } else if (progressRatio >= 0.5 && progressRatio < 1) {
      faceExpression = 'happy';
      label = 'Growing healthy and strong! 🌿';
    } else if (progressRatio === 1) {
      faceExpression = 'bloomed';
      label = 'A majestic smiling flower bloomed! 🎉🌻';
    }

    return (
      <div className="flex flex-col items-center justify-center p-6 bg-white/90 border-4 border-slate-200 rounded-[2rem] shadow-sm text-center relative overflow-hidden">
        {/* Background sparkles when done */}
        {progressRatio === 1 && (
          <div className="absolute inset-0 pointer-events-none">
            <motion.div 
              animate={{ opacity: [0.1, 0.4, 0.1], scale: [0.95, 1.05, 0.95] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute inset-0 bg-yellow-100/30 rounded-[2rem]"
            />
          </div>
        )}

        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-1.5 justify-center z-10">
          <Sparkle className="w-4 h-4 text-yellow-400 fill-yellow-400 animate-pulse" />
          Garden Companion
        </h4>

        {/* The dynamic SVG flower */}
        <div className="relative w-48 h-48 flex items-center justify-center z-10">
          <svg viewBox="0 0 200 200" className="w-40 h-40">
            {/* The Clay Pot */}
            <g transform="translate(0, 20)">
              {/* Ground Soil */}
              <ellipse cx="100" cy="140" rx="36" ry="12" fill="#78350F" opacity="0.8" />
              {/* Cute smiling clay pot */}
              <path d="M70,130 L130,130 L122,170 C120,175 115,178 110,178 L90,178 C85,178 80,175 78,170 Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="3" />
              {/* Pot rim */}
              <rect x="66" y="122" width="68" height="10" rx="4" fill="#FB923C" stroke="#C2410C" strokeWidth="3" />
              
              {/* Pot face */}
              <circle cx="90" cy="151" r="2.5" fill="#5F0B0B" />
              <circle cx="110" cy="151" r="2.5" fill="#5F0B0B" />
              <path d="M96,155 Q100,159 104,155" fill="none" stroke="#5F0B0B" strokeWidth="2" strokeLinecap="round" />
              {/* Blush cheeks on the pot */}
              <circle cx="85" cy="153" r="2" fill="#F43F5E" opacity="0.6" />
              <circle cx="115" cy="153" r="2" fill="#F43F5E" opacity="0.6" />
            </g>

            {/* Seed Stage (0% Done) */}
            {progressRatio === 0 && (
              <g transform="translate(0, 10)">
                {/* A cute little sleeping seed resting in the soil */}
                <circle cx="100" cy="122" r="11" fill="#DDB892" stroke="#7F5539" strokeWidth="3" />
                <path d="M100,111 C96,112 95,117 99,119" fill="none" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
                {/* Sleepy closed eyes */}
                <path d="M96,122 Q98,124 100,122" fill="none" stroke="#7F5539" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M102,122 Q104,124 106,122" fill="none" stroke="#7F5539" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="95" cy="123" r="1" fill="#F43F5E" opacity="0.8" />
                <circle cx="105" cy="123" r="1" fill="#F43F5E" opacity="0.8" />
              </g>
            )}

            {/* Sprout Stage (1% - 49% Done) */}
            {progressRatio > 0 && progressRatio < 0.5 && (
              <g>
                {/* Tiny curved stem */}
                <path d="M100,132 Q103,115 100,105" fill="none" stroke="#22C55E" strokeWidth="4.5" strokeLinecap="round" />
                {/* Left Leaf */}
                <path d="M100,105 C90,102 85,110 100,111 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
                {/* Right Leaf */}
                <path d="M100,105 C110,102 115,110 100,111 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
                {/* Curious face in the center of stem height */}
                <g transform="translate(0, -10)">
                  <circle cx="100" cy="118" r="9" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
                  <circle cx="97" cy="117" r="1.5" fill="#14532D" />
                  <circle cx="103" cy="117" r="1.5" fill="#14532D" />
                  <circle cx="100" cy="121" r="2" fill="#E11D48" />
                </g>
              </g>
            )}

            {/* Medium Stem Stage (50% - 99% Done) */}
            {progressRatio >= 0.5 && progressRatio < 1 && (
              <g>
                {/* Tall direct stem */}
                <path d="M100,135 L100,75" fill="none" stroke="#22C55E" strokeWidth="5.5" strokeLinecap="round" />
                {/* Higher leaves */}
                <path d="M100,105 C85,100 82,112 100,112 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
                <path d="M100,90 C115,85 118,97 100,97 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
                
                {/* Unbloomed flower bud head */}
                <circle cx="100" cy="72" r="16" fill="#F59E0B" stroke="#B45309" strokeWidth="3" />
                {/* Swirling petals around the bud */}
                <path d="M90,62 Q100,50 110,62" fill="none" stroke="#D97706" strokeWidth="2" />
                
                {/* Happy blushing face */}
                <circle cx="94" cy="72" r="2" fill="#78350F" />
                <circle cx="106" cy="72" r="2" fill="#78350F" />
                <path d="M98,76 Q100,79 102,76" fill="none" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
                <circle cx="91" cy="74" r="1.5" fill="#F43F5E" opacity="0.8" />
                <circle cx="109" cy="74" r="1.5" fill="#F43F5E" opacity="0.8" />
              </g>
            )}

            {/* Fully Bloomed flower (100% Done) */}
            {progressRatio === 1 && (
              <g>
                {/* High Stem */}
                <path d="M100,135 L100,70" fill="none" stroke="#22C55E" strokeWidth="6" strokeLinecap="round" />
                {/* Big broad leaves */}
                <path d="M100,110 C80,105 75,120 100,120 Z" fill="#22C55E" stroke="#15803D" strokeWidth="3" />
                <path d="M100,95 C120,90 125,105 100,105 Z" fill="#22C55E" stroke="#15803D" strokeWidth="3" />

                {/* Flowering Petals & Face - Waving gently back and forth as a single unit without drifting */}
                <g transform="translate(100, 68)">
                  <motion.g 
                    animate={{ rotate: [-6, 6, -6] }}
                    transition={{ ease: "easeInOut", duration: 4, repeat: Infinity }}
                    style={{ originX: 0, originY: 0 }}
                  >
                    {/* Petals */}
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
                      <ellipse
                        key={i}
                        cx="0"
                        cy="-26"
                        rx="14"
                        ry="22"
                        fill="#FBBF24"
                        stroke="#D97706"
                        strokeWidth="3"
                        transform={`rotate(${angle})`}
                      />
                    ))}

                    {/* Big happy golden flower center */}
                    <circle cx="0" cy="0" r="24" fill="#F97316" stroke="#C2410C" strokeWidth="3" />
                    
                    {/* Big shiny animated face */}
                    <g>
                      {/* Eyes */}
                      <circle cx="-9" cy="-4" r="3.5" fill="#2D0606" />
                      <circle cx="9" cy="-4" r="3.5" fill="#2D0606" />
                      {/* Eye sparkles */}
                      <circle cx="-8" cy="-5.5" r="1" fill="#FFFFFF" />
                      <circle cx="10" cy="-5.5" r="1" fill="#FFFFFF" />
                      {/* Huge smiling open mouth */}
                      <path d="M-6,4 Q0,14 6,4 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="2" />
                      {/* Blush Cheeks */}
                      <circle cx="-14" cy="1" r="3" fill="#FDA4AF" />
                      <circle cx="14" cy="1" r="3" fill="#FDA4AF" />
                    </g>
                  </motion.g>
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Status Text & Encouragement */}
        <div className="mt-4 filter dropdown-shadow-md">
          <p className="text-sm font-black text-slate-800 leading-normal font-sans">{label}</p>
          <div className="mt-2 w-full max-w-[200px] h-3 bg-slate-100 rounded-full border-2 border-slate-200 overflow-hidden mx-auto shadow-inner flex">
            <motion.div 
              className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressRatio * 100}%` }}
              transition={{ type: 'spring', damping: 15 }}
            />
          </div>
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mt-1.5 block">
            {completedCount} of {totalCount} goals complete ({Math.round(progressRatio * 100)}%)
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 w-full max-w-5xl mx-auto h-full pb-16">
      
      {/* Title block */}
      <div className="bg-white/90 border-4 border-slate-200 p-6 md:p-8 rounded-[3rem] shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
            <Sparkles className="w-8 h-8 text-indigo-500 animate-pulse" />
            Productive Planner Hub
          </h2>
          <p className="text-slate-600 font-medium text-sm mt-1">
            Grow your study garden by writing and finishing your customizable milestones! 🌸
          </p>
        </div>
        <div className="flex gap-2">
          {totalCount > 0 && (
            <button 
              onClick={() => {
                if (confirm("Are you sure you want to clear your task list for this timeline?")) {
                  clearTasks();
                }
              }}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 border-2 border-slate-200 text-slate-600 hover:bg-slate-200 hover:border-slate-350 hover:text-slate-900 transition-all font-black text-xs uppercase tracking-widest"
            >
              Clear Workspace
            </button>
          )}
        </div>
      </div>

      {/* Grid: 3 Vibe timelines and active list */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Creation Vibe Options Side (1/4 column) */}
        <div className="lg:col-span-1 space-y-4">
          <p className="text-xs font-black text-slate-500 uppercase tracking-widest pl-2">Choose Your Vibe</p>
          
          {/* Daily Sprinkles Option */}
          <button 
            onClick={() => setTimeline('sprinkles')}
            className={`w-full text-left p-4 rounded-[2rem] border-4 transition-all shadow-sm flex flex-col gap-2 relative overflow-hidden group ${
              timeline === 'sprinkles' 
                ? 'bg-emerald-50/70 border-emerald-400 rotate-1' 
                : 'bg-white border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-black tracking-widest bg-emerald-100 border border-emerald-200 text-emerald-800 px-2.5 py-0.5 rounded-full">
                Sprinkles
              </span>
              <Smile className={`w-5 h-5 text-emerald-400 ${timeline === 'sprinkles' && 'animate-bounce'}`} />
            </div>
            <h4 className="font-extrabold text-[#065F46] text-base">Daily Sprinkles</h4>
            <p className="text-xs text-emerald-700/80 leading-relaxed">
              Quick, checklists of cute bite-sized daily tasks. Light and easy.
            </p>
          </button>

          {/* Daily Star Option */}
          <button 
            onClick={() => setTimeline('star')}
            className={`w-full text-left p-4 rounded-[2rem] border-4 transition-all shadow-sm flex flex-col gap-2 relative overflow-hidden group ${
              timeline === 'star' 
                ? 'bg-rose-50/70 border-rose-400 -rotate-1' 
                : 'bg-white border-slate-200 hover:border-rose-300 hover:bg-rose-50/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-black tracking-widest bg-rose-100 border border-rose-200 text-rose-800 px-2.5 py-0.5 rounded-full">
                Daily Star
              </span>
              <Star className={`w-5 h-5 text-rose-400 ${timeline === 'star' && 'animate-spin'}`} style={{ animationDuration: '6s' }} />
            </div>
            <h4 className="font-extrabold text-[#9F1239] text-base">Daily Star</h4>
            <p className="text-xs text-rose-700/80 leading-relaxed">
              Restricted to 1-3 critical high-impact objectives today. No clutter.
            </p>
          </button>

          {/* Growing Garden Option */}
          <button 
            onClick={() => setTimeline('garden')}
            className={`w-full text-left p-4 rounded-[2rem] border-4 transition-all shadow-sm flex flex-col gap-2 relative overflow-hidden group ${
              timeline === 'garden' 
                ? 'bg-purple-50/70 border-purple-400 rotate-1' 
                : 'bg-white border-slate-200 hover:border-purple-300 hover:bg-purple-50/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-black tracking-widest bg-purple-100 border border-purple-200 text-purple-800 px-2.5 py-0.5 rounded-full">
                Roadmap
              </span>
              <Compass className={`w-5 h-5 text-purple-400 ${timeline === 'garden' && 'rotate-12'}`} />
            </div>
            <h4 className="font-extrabold text-[#6B21A8] text-base">Growing Garden</h4>
            <p className="text-xs text-purple-700/80 leading-relaxed">
              Monthly milestones or roadmap plans. Big picture weekly milestones.
            </p>
          </button>
        </div>

        {/* Input Form & ToDo List (2/4 columns) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main timeline workspace container */}
          <div className={`p-6 rounded-[2.5rem] border-4 ${currentTheme.border} ${currentTheme.bg} shadow-md transition-all`}>
            
            <div className="flex items-center justify-between mb-4 border-b border-dashed border-slate-250 pb-3">
              <h3 className="text-lg font-black text-slate-800 capitalize">
                {timeline === 'sprinkles' && '🧁 Daily Sprinkles checklist'}
                {timeline === 'star' && '🌟 Daily Star (Max 3 goals)'}
                {timeline === 'garden' && '🌾 Growing Garden Roadmap'}
              </h3>
              {timeline === 'star' && (
                <span className="text-[10px] font-black uppercase bg-white border px-2.5 py-0.5 rounded-full text-rose-500 shadow-sm">
                  {currentTimelineTasks.length}/3 shine
                </span>
              )}
            </div>

            {/* Form for adding a task */}
            <form onSubmit={handleSubmit} className="flex gap-2 mb-6">
              <input 
                type="text"
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder={
                  timeline === 'star' 
                    ? currentTimelineTasks.length >= 3 
                      ? "Only 3 stars can shine today!" 
                      : "Add an epic core objective..."
                    : timeline === 'garden'
                      ? "Add a weekly milestone to cultivate..."
                      : "Bite-sized sprinkle task..."
                }
                disabled={timeline === 'star' && currentTimelineTasks.length >= 3}
                className={`flex-1 bg-white border-2 border-slate-200 px-4 py-3 text-xs sm:text-sm font-extrabold text-slate-800 rounded-2xl outline-none focus:ring-4 transition-all shadow-inner disabled:bg-slate-50 disabled:opacity-50 ${currentTheme.inputFocus}`}
              />
              <button 
                type="submit"
                disabled={!taskInput.trim() || (timeline === 'star' && currentTimelineTasks.length >= 3)}
                className={`p-3 rounded-2xl font-black text-xs uppercase tracking-widest cursor-pointer transition-all active:scale-95 flex items-center justify-center min-w-[50px] shadow-sm disabled:opacity-50 ${currentTheme.accent}`}
              >
                <Plus className="w-5 h-5 stroke-[3px]" />
              </button>
            </form>

            {/* Empty State vs Tasks List */}
            <AnimatePresence mode="popLayout">
              {currentTimelineTasks.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white/80 border-2 border-dashed border-slate-350 p-10 rounded-[2rem] text-center"
                >
                  <p className="text-4xl">☁️</p>
                  <p className="text-slate-805 font-black text-base mt-3">All caught up!</p>
                  <p className="text-slate-500 text-xs font-semibold mt-1">Time to relax ☕✨</p>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {currentTimelineTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      layout
                      className={`flex items-center gap-3 bg-white p-3.5 rounded-2xl border-2 hover:border-slate-350 transition-all shadow-sm ${
                        task.completed ? 'opacity-80 border-slate-205' : 'border-slate-200'
                      }`}
                    >
                      {/* Chunky Checkbox */}
                      <button 
                        type="button"
                        onClick={() => toggleTask(task.id, celebrate)}
                        className={`w-7 h-7 rounded-xl border-3 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                          task.completed 
                            ? 'bg-emerald-400 border-emerald-500 text-white' 
                            : 'border-slate-300 hover:border-slate-400 bg-slate-50'
                        }`}
                      >
                        {task.completed && <BadgeCheck className="w-5 h-5 shrink-0 stroke-[3px]" />}
                      </button>

                      {/* Task Text */}
                      <span className={`text-xs sm:text-sm font-black flex-1 break-words select-none leading-normal ${
                        task.completed ? 'line-through text-slate-400 font-bold' : 'text-slate-850'
                      }`}>
                        {task.text}
                      </span>

                      {/* Trash action */}
                      <button 
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Growth Companion (1/4 column) */}
        <div className="lg:col-span-1">
          {renderGrowthCompanion()}
        </div>
      </div>
    </div>
  );
}
