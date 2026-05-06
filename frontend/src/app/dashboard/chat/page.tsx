"use client";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, FileText, Loader2, Settings,
  Trash2, Globe, Code2, BookOpen, GraduationCap,
  Brain, Lightbulb, ChevronDown, Mic, Volume2
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { chatAPI, documentsAPI } from "@/lib/api";
import { useChatStore, useDocumentStore } from "@/lib/store";

const MODES = [
  { id: "general", label: "General", icon: Bot, desc: "Standard AI explanation" },
  { id: "exam", label: "Exam Mode", icon: GraduationCap, desc: "Exam-ready answers" },
  { id: "interview", label: "Interview", icon: Lightbulb, desc: "Interview preparation" },
  { id: "coding", label: "Coding", icon: Code2, desc: "Code explanation" },
  { id: "teach", label: "Teach Me", icon: Brain, desc: "Step-by-step teaching" },
  { id: "eli5", label: "ELI5", icon: BookOpen, desc: "Explain like I'm 10" },
];

const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिंदी" },
  { id: "kn", label: "ಕನ್ನಡ" },
];

export default function ChatPage() {
  const {
    messages, sessionId, isLoading, mode, language,
    addMessage, setSessionId, setLoading, setMode, setLanguage, clearChat
  } = useChatStore();
  const { selectedDocumentId, setSelectedDocument } = useDocumentStore();
  const [input, setInput] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then((r) => r.data),
  });
  const processedDocs = docs.filter((d: any) => d.is_processed);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    addMessage({ role: "user", content: trimmed });
    setInput("");
    setLoading(true);

    try {
      const { data } = await chatAPI.sendMessage({
        document_id: selectedDocumentId ?? undefined,
        session_id: sessionId ?? undefined,
        message: trimmed,
        mode,
        language,
      });
      if (!sessionId) setSessionId(data.session_id);
      addMessage({ role: "assistant", content: data.answer, sources: data.sources });
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to send message");
      addMessage({ role: "assistant", content: "Sorry, I encountered an error. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const speak = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text.replace(/[#*`]/g, ""));
      window.speechSynthesis.speak(utt);
    }
  };

  const selectedDoc = processedDocs.find((d: any) => d.id === selectedDocumentId);
  const currentMode = MODES.find((m) => m.id === mode)!;

  return (
    <div style={{ display: "flex", height: "100%", flexDirection: "column" }}>
      {/* ─── Top Bar ─── */}
      <div style={{
        padding: "14px 24px", borderBottom: "1px solid #e2e8f0",
        background: "white", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Doc selector */}
          <div style={{ position: "relative" }}>
            <select
              value={selectedDocumentId ?? ""}
              onChange={(e) => setSelectedDocument(e.target.value ? Number(e.target.value) : null)}
              style={{
                padding: "7px 28px 7px 10px", borderRadius: 8, border: "1px solid #e2e8f0",
                fontSize: 13, fontWeight: 500, color: "#374151", background: "white",
                cursor: "pointer", outline: "none", appearance: "none", fontFamily: "Inter, sans-serif",
              }}
            >
              <option value="">No document selected</option>
              {processedDocs.map((d: any) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
            <ChevronDown size={13} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", pointerEvents: "none" }} />
          </div>

          {/* Mode pills */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {MODES.map((m) => (
              <button
                key={m.id}
                className={`mode-pill ${mode === m.id ? "selected" : ""}`}
                onClick={() => setMode(m.id)}
                title={m.desc}
              >
                <m.icon size={12} />
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* Language */}
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{
              padding: "6px 8px", borderRadius: 8, border: "1px solid #e2e8f0",
              fontSize: 12, color: "#374151", background: "white", cursor: "pointer", outline: "none",
              fontFamily: "Inter, sans-serif",
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>

          {/* Clear */}
          {messages.length > 0 && (
            <button
              onClick={() => { clearChat(); toast.success("Chat cleared"); }}
              style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fef2f2", color: "#ef4444", cursor: "pointer", fontSize: 12 }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ─── Messages ─── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", marginTop: "15vh" }}>
            <div style={{ width: 64, height: 64, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <Bot size={30} color="white" />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
              {selectedDoc ? `Chatting with: ${selectedDoc.title}` : "Enginuity AI Chat"}
            </h2>
            <p style={{ color: "#64748b", fontSize: 14, maxWidth: 400, margin: "0 auto" }}>
              {selectedDoc
                ? `Ask anything about "${selectedDoc.title}". I'll answer using the document as context.`
                : "Select a document above to get context-aware answers, or ask general engineering questions."
              }
            </p>
            <div style={{ marginTop: 20, display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              {["Explain the main concepts", "Give me exam questions", "Summarize page 1", "Explain like I'm 10"].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid #e2e8f0", background: "white", fontSize: 13, color: "#374151", cursor: "pointer", fontFamily: "Inter, sans-serif" }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ display: "flex", gap: 10, alignItems: "flex-start", flexDirection: msg.role === "user" ? "row-reverse" : "row" }}
            >
              {/* Avatar */}
              <div style={{
                width: 32, height: 32, borderRadius: 999, flexShrink: 0,
                background: msg.role === "user" ? "#6366f1" : "#f1f5f9",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {msg.role === "user"
                  ? <User size={15} color="white" />
                  : <Bot size={15} color="#6366f1" />
                }
              </div>

              <div style={{ maxWidth: "78%" }}>
                <div className={msg.role === "user" ? "chat-bubble-user" : "chat-bubble-ai"}>
                  {msg.role === "assistant" ? (
                    <div className="prose-ai">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>
                  ) : msg.content}
                </div>

                {/* Actions for AI messages */}
                {msg.role === "assistant" && (
                  <div style={{ display: "flex", gap: 8, marginTop: 6, paddingLeft: 4 }}>
                    <button
                      onClick={() => speak(msg.content)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", display: "flex", alignItems: "center", gap: 4, fontSize: 11 }}
                    >
                      <Volume2 size={12} /> Listen
                    </button>
                    {msg.sources && msg.sources.length > 0 && (
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>
                        · {msg.sources.length} source{msg.sources.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <div style={{ width: 32, height: 32, borderRadius: 999, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Bot size={15} color="#6366f1" />
            </div>
            <div className="chat-bubble-ai" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Loader2 size={14} className="animate-spin" color="#6366f1" />
              <span style={{ color: "#94a3b8", fontSize: 13 }}>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ─── Input ─── */}
      <div style={{ padding: "16px 24px", borderTop: "1px solid #e2e8f0", background: "white" }}>
        <div style={{
          display: "flex", gap: 10, alignItems: "flex-end",
          border: "1px solid #e2e8f0", borderRadius: 14, padding: "10px 14px",
          background: "white", boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          transition: "border-color 0.2s",
        }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask anything${selectedDoc ? ` about "${selectedDoc.title}"` : ""}… (Enter to send, Shift+Enter for newline)`}
            rows={1}
            style={{
              flex: 1, border: "none", outline: "none", resize: "none",
              fontFamily: "Inter, sans-serif", fontSize: 14, color: "#0f172a",
              lineHeight: 1.5, maxHeight: 120, overflowY: "auto", background: "transparent",
            }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = Math.min(el.scrollHeight, 120) + "px";
            }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            style={{
              width: 36, height: 36, borderRadius: 10, border: "none", flexShrink: 0,
              background: input.trim() && !isLoading ? "#6366f1" : "#e2e8f0",
              cursor: input.trim() && !isLoading ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background 0.2s",
            }}
          >
            <Send size={15} color={input.trim() && !isLoading ? "white" : "#94a3b8"} />
          </button>
        </div>
        <p style={{ fontSize: 11, color: "#cbd5e1", textAlign: "center", marginTop: 8 }}>
          Mode: <strong>{currentMode.label}</strong> · Language: <strong>{language.toUpperCase()}</strong>
        </p>
      </div>
    </div>
  );
}
