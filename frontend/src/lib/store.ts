import { create } from "zustand";
import { persist } from "zustand/middleware";

interface User {
  id: number;
  name: string;
  email: string;
  level: string;
  xp_points: number;
  streak_count: number;
  streak_freeze: number;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (partial: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) => {
        localStorage.setItem("enginuity_token", token);
        set({ user, token, isAuthenticated: true });
      },
      updateUser: (partial) =>
        set((state) => ({ user: state.user ? { ...state.user, ...partial } : null })),
      logout: () => {
        localStorage.removeItem("enginuity_token");
        localStorage.removeItem("enginuity_user");
        set({ user: null, token: null, isAuthenticated: false });
      },
    }),
    {
      name: "enginuity_user",
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// ─── Document Store ───────────────────────────────────────────────────────
interface DocumentStore {
  selectedDocumentId: number | null;
  setSelectedDocument: (id: number | null) => void;
}

export const useDocumentStore = create<DocumentStore>((set) => ({
  selectedDocumentId: null,
  setSelectedDocument: (id) => set({ selectedDocumentId: id }),
}));

// ─── Chat Store ───────────────────────────────────────────────────────────
interface ChatMessage {
  id?: number;
  role: "user" | "assistant";
  content: string;
  sources?: any[];
  created_at?: string;
}

interface ChatStore {
  messages: ChatMessage[];
  sessionId: number | null;
  isLoading: boolean;
  mode: string;
  language: string;
  addMessage: (msg: ChatMessage) => void;
  setSessionId: (id: number) => void;
  setLoading: (loading: boolean) => void;
  setMode: (mode: string) => void;
  setLanguage: (lang: string) => void;
  clearChat: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  sessionId: null,
  isLoading: false,
  mode: "general",
  language: "en",
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  setSessionId: (id) => set({ sessionId: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setMode: (mode) => set({ mode }),
  setLanguage: (lang) => set({ language: lang }),
  clearChat: () => set({ messages: [], sessionId: null }),
}));
