import { create } from 'zustand';

export interface PlannerTask {
  id: string;
  text: string;
  completed: boolean;
  timeline: 'sprinkles' | 'star' | 'garden';
  createdAt: number;
}

export type TimelineType = 'sprinkles' | 'star' | 'garden';

interface PlannerState {
  timeline: TimelineType;
  tasks: PlannerTask[];
  setTimeline: (type: TimelineType) => void;
  addTask: (text: string) => boolean; // Returns true if task was added successfully, false if limit/error
  toggleTask: (id: string, onCompleteEffect?: () => void) => void;
  deleteTask: (id: string) => void;
  clearTasks: () => void;
}

export const usePlannerStore = create<PlannerState>((set, get) => {
  // Load initial state from localStorage if available
  const savedTimeline = typeof window !== 'undefined' ? localStorage.getItem('planner_timeline') as TimelineType : 'sprinkles';
  const savedTasks = typeof window !== 'undefined' ? localStorage.getItem('planner_tasks') : null;
  
  const initialTimeline: TimelineType = savedTimeline || 'sprinkles';
  const initialTasks: PlannerTask[] = savedTasks ? JSON.parse(savedTasks) : [
    { id: '1', text: 'Water my virtual workspace plant 🌿', completed: false, timeline: 'sprinkles', createdAt: Date.now() - 3000 },
    { id: '2', text: 'Review today\'s notes with a cup of tea ☕', completed: false, timeline: 'sprinkles', createdAt: Date.now() - 2000 },
    { id: '3', text: 'Complete a 25-minute study sprint ⏱️', completed: false, timeline: 'sprinkles', createdAt: Date.now() - 1000 }
  ];

  return {
    timeline: initialTimeline,
    tasks: initialTasks,

    setTimeline: (type: TimelineType) => {
      set({ timeline: type });
      if (typeof window !== 'undefined') {
        localStorage.setItem('planner_timeline', type);
      }
    },

    addTask: (text: string) => {
      const trimmedText = text.trim();
      if (!trimmedText) return false;

      const currentTimeline = get().timeline;
      const currentTasks = get().tasks.filter(t => t.timeline === currentTimeline);

      // Restriction: "Daily Star" is restricted to 1-3 tasks max
      if (currentTimeline === 'star' && currentTasks.length >= 3) {
        return false;
      }

      const newTask: PlannerTask = {
        id: Math.random().toString(36).substring(2, 9),
        text: trimmedText,
        completed: false,
        timeline: currentTimeline,
        createdAt: Date.now()
      };

      const updatedTasks = [...get().tasks, newTask];
      set({ tasks: updatedTasks });
      if (typeof window !== 'undefined') {
        localStorage.setItem('planner_tasks', JSON.stringify(updatedTasks));
      }
      return true;
    },

    toggleTask: (id: string, onCompleteEffect?: () => void) => {
      const updatedTasks = get().tasks.map(task => {
        if (task.id === id) {
          const newCompleted = !task.completed;
          if (newCompleted && onCompleteEffect) {
            // Trigger celebration
            onCompleteEffect();
          }
          return { ...task, completed: newCompleted };
        }
        return task;
      });

      set({ tasks: updatedTasks });
      if (typeof window !== 'undefined') {
        localStorage.setItem('planner_tasks', JSON.stringify(updatedTasks));
      }
    },

    deleteTask: (id: string) => {
      const updatedTasks = get().tasks.filter(task => task.id !== id);
      set({ tasks: updatedTasks });
      if (typeof window !== 'undefined') {
        localStorage.setItem('planner_tasks', JSON.stringify(updatedTasks));
      }
    },

    clearTasks: () => {
      const currentTimeline = get().timeline;
      // Filter out only tasks of the current timeline, leave others intact
      const updatedTasks = get().tasks.filter(task => task.timeline !== currentTimeline);
      set({ tasks: updatedTasks });
      if (typeof window !== 'undefined') {
        localStorage.setItem('planner_tasks', JSON.stringify(updatedTasks));
      }
    }
  };
});
