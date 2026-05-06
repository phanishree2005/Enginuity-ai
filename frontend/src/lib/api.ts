import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("enginuity_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("enginuity_token");
      localStorage.removeItem("enginuity_user");
      window.location.href = "/auth/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post("/auth/register", data),
  login: (email: string, password: string) => {
    const form = new URLSearchParams();
    form.append("username", email);
    form.append("password", password);
    return api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },
  me: () => api.get("/auth/me"),
};

// ─── Documents ─────────────────────────────────────────────────────────────
export const documentsAPI = {
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/documents/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  list: () => api.get("/documents/"),
  get: (id: number) => api.get(`/documents/${id}`),
  delete: (id: number) => api.delete(`/documents/${id}`),
  explainPage: (id: number, page: number, mode: string, language: string) =>
    api.post(`/documents/${id}/explain-page`, { page_number: page, mode, language }),
};

// ─── Chat ──────────────────────────────────────────────────────────────────
export const chatAPI = {
  sendMessage: (data: {
    document_id?: number;
    session_id?: number;
    message: string;
    mode?: string;
    language?: string;
  }) => api.post("/chat/message", data),
  getSessions: () => api.get("/chat/sessions"),
  getMessages: (sessionId: number) => api.get(`/chat/sessions/${sessionId}/messages`),
  deleteSession: (id: number) => api.delete(`/chat/sessions/${id}`),
  explainCode: (code: string, targetLanguage?: string) =>
    api.post("/chat/explain-code", { code, target_language: targetLanguage }),
};

// ─── Quiz ──────────────────────────────────────────────────────────────────
export const quizAPI = {
  generate: (data: {
    document_id: number;
    quiz_type: string;
    difficulty: string;
    count: number;
  }) => api.post("/quiz/generate", data),
  submit: (data: {
    document_id?: number;
    quiz_type: string;
    score: number;
    total_questions: number;
    correct_answers: number;
    time_taken_seconds: number;
    weak_topics: string[];
  }) => api.post("/quiz/submit", data),
  history: () => api.get("/quiz/history"),
};

// ─── Notes ─────────────────────────────────────────────────────────────────
export const notesAPI = {
  generate: (data: { document_id: number; note_type: string }) =>
    api.post("/notes/generate", data),
  list: () => api.get("/notes/"),
  get: (id: number) => api.get(`/notes/${id}`),
  delete: (id: number) => api.delete(`/notes/${id}`),
};

// ─── Flashcards ────────────────────────────────────────────────────────────
export const flashcardsAPI = {
  generate: (data: { document_id: number; count: number }) =>
    api.post("/flashcards/generate", data),
  list: (document_id?: number) =>
    api.get("/flashcards/", { params: document_id ? { document_id } : {} }),
  review: (flashcard_id: number, correct: boolean) =>
    api.post("/flashcards/review", { flashcard_id, correct }),
};

// ─── Analytics ─────────────────────────────────────────────────────────────
export const analyticsAPI = {
  dashboard: () => api.get("/analytics/dashboard"),
  recordSession: (data: { minutes_studied: number; xp_earned: number; topics: string[] }) =>
    api.post("/analytics/record-session", data),
};

export default api;
