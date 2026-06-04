import { create } from 'zustand';

export interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  confidence?: number;
  isFallback?: boolean;
  chatLogId?: string;
  suggestions?: string[];
  feedbackRating?: number; // 1 = Thumbs Up, -1 = Thumbs Down, undefined/0 = None
}

interface AppState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  messages: Message[];
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  clearMessages: () => void;
  sessionId: string;
}

export const useStore = create<AppState>((set) => ({
  theme: 'dark',
  toggleTheme: () => set((state) => {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return { theme: newTheme };
  }),
  messages: [{ id: '1', sender: 'bot', text: 'Hello! I am SmartFAQ AI. How can I help you today?' }],
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (id, updates) => set((state) => ({
    messages: state.messages.map((msg) => msg.id === id ? { ...msg, ...updates } : msg)
  })),
  clearMessages: () => set({ messages: [{ id: '1', sender: 'bot', text: 'Hello! I am SmartFAQ AI. How can I help you today?' }] }),
  sessionId: Math.random().toString(36).substring(7),
}));
