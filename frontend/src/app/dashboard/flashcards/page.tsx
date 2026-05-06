"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, RotateCcw, Check, X, Loader2,
  Star, Flame, TrendingUp, ChevronRight, ChevronLeft, Eye, EyeOff
} from "lucide-react";
import toast from "react-hot-toast";
import { flashcardsAPI, documentsAPI } from "@/lib/api";

export default function FlashcardsPage() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"browse" | "study">("browse");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [genDocId, setGenDocId] = useState(0);
  const [genCount, setGenCount] = useState(15);
  const [generating, setGenerating] = useState(false);
  const [filterDoc, setFilterDoc] = useState<number | undefined>(undefined);

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ["flashcards", filterDoc],
    queryFn: () => flashcardsAPI.list(filterDoc).then((r) => r.data),
  });

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then((r) => r.data),
  });
  const processedDocs = docs.filter((d: any) => d.is_processed);

  const reviewMutation = useMutation({
    mutationFn: ({ id, correct }: { id: number; correct: boolean }) =>
      flashcardsAPI.review(id, correct),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["flashcards"] });
      if (vars.correct) toast.success("+3 XP");
    },
  });

  const generateCards = async () => {
    if (!genDocId) { toast.error("Select a document"); return; }
    setGenerating(true);
    try {
      await flashcardsAPI.generate({ document_id: genDocId, count: genCount });
      qc.invalidateQueries({ queryKey: ["flashcards"] });
      toast.success(`${genCount} flashcards generated! ✨`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const currentCard = cards[currentIdx];

  const DIFF_COLORS: Record<string, { bg: string; color: string }> = {
    easy: { bg: "#ecfdf5", color: "#10b981" },
    medium: { bg: "#fffbeb", color: "#f59e0b" },
    hard: { bg: "#fef2f2", color: "#ef4444" },
  };

  return (
    <div style={{ padding: 32, maxWidth: 900, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 4 }}>Flashcards</h1>
          <p style={{ color: "#64748b", fontSize: 14 }}>{cards.length} cards · Spaced repetition learning</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={() => setMode(mode === "browse" ? "study" : "browse")}
            className={mode === "study" ? "btn-primary" : "btn-secondary"}
            style={{ padding: "8px 16px", fontSize: 13 }}
          >
            <Star size={13} /> {mode === "study" ? "Browse Mode" : "Study Mode"}
          </button>
        </div>
      </div>

      {/* Generator */}
      <div className="card" style={{ padding: 20, marginBottom: 24, display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 160 }}>
          <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 6 }}>Document</label>
          <select
            value={genDocId}
            onChange={(e) => setGenDocId(Number(e.target.value))}
            style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13, fontFamily: "Inter, sans-serif", outline: "none" }}
          >
            <option value={0}>Select document...</option>
            {processedDocs.map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </div>
        <div style={{ width: 120 }}>
          <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 6 }}>Count: {genCount}</label>
          <input type="range" min={5} max={30} value={genCount} onChange={(e) => setGenCount(Number(e.target.value))}
            style={{ width: "100%", accentColor: "#6366f1" }} />
        </div>
        <button onClick={generateCards} disabled={generating || !genDocId} className="btn-primary" style={{ padding: "9px 18px", fontSize: 13 }}>
          {generating ? <><Loader2 size={13} className="animate-spin" /> Generating...</> : <><Plus size={13} /> Generate</>}
        </button>
      </div>

      {isLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 12 }} />)}
        </div>
      ) : cards.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <Star size={44} color="#e2e8f0" style={{ margin: "0 auto 12px", display: "block" }} />
          <p style={{ fontWeight: 600, color: "#94a3b8" }}>No flashcards yet</p>
          <p style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>Generate flashcards from your documents above</p>
        </div>
      ) : mode === "study" ? (
        /* ─── Study Mode ─── */
        <div>
          <div style={{ textAlign: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 13, color: "#94a3b8" }}>{currentIdx + 1} / {cards.length}</span>
            <div style={{ height: 3, background: "#f1f5f9", borderRadius: 999, margin: "8px 0", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${((currentIdx + 1) / cards.length) * 100}%`, background: "linear-gradient(90deg, #6366f1, #8b5cf6)", transition: "width 0.3s" }} />
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx + String(flipped)}
              initial={{ opacity: 0, rotateY: flipped ? -90 : 90 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div
                className="card"
                onClick={() => setFlipped(!flipped)}
                style={{ padding: 40, textAlign: "center", cursor: "pointer", minHeight: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", marginBottom: 20 }}
              >
                <div style={{ marginBottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
                  {!flipped ? (
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#6366f1", background: "#eef2ff", padding: "2px 10px", borderRadius: 999 }}>Question</span>
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#10b981", background: "#ecfdf5", padding: "2px 10px", borderRadius: 999 }}>Answer</span>
                  )}
                  {currentCard?.difficulty && (
                    <span style={{ ...DIFF_COLORS[currentCard.difficulty], fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>
                      {currentCard.difficulty}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: flipped ? 15 : 17, lineHeight: 1.6, color: "#0f172a", fontWeight: flipped ? 400 : 600 }}>
                  {flipped ? currentCard?.answer : currentCard?.question}
                </p>
                <p style={{ fontSize: 11, color: "#cbd5e1", marginTop: 12 }}>
                  {flipped ? "Click to see question" : "Click to reveal answer"}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          {flipped && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              style={{ display: "flex", gap: 12, justifyContent: "center", marginBottom: 20 }}>
              <button
                onClick={() => { reviewMutation.mutate({ id: currentCard.id, correct: false }); setFlipped(false); setCurrentIdx((i) => Math.min(i + 1, cards.length - 1)); }}
                style={{ padding: "10px 24px", borderRadius: 10, border: "2px solid #fca5a5", background: "#fef2f2", color: "#ef4444", cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
              >
                <X size={16} /> Didn't know
              </button>
              <button
                onClick={() => { reviewMutation.mutate({ id: currentCard.id, correct: true }); setFlipped(false); setCurrentIdx((i) => Math.min(i + 1, cards.length - 1)); }}
                style={{ padding: "10px 24px", borderRadius: 10, border: "2px solid #6ee7b7", background: "#ecfdf5", color: "#10b981", cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
              >
                <Check size={16} /> Got it!
              </button>
            </motion.div>
          )}

          <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
            <button onClick={() => { setCurrentIdx(Math.max(0, currentIdx - 1)); setFlipped(false); }} className="btn-secondary" disabled={currentIdx === 0}>
              <ChevronLeft size={14} /> Prev
            </button>
            <button onClick={() => { setCurrentIdx(Math.min(cards.length - 1, currentIdx + 1)); setFlipped(false); }} className="btn-secondary" disabled={currentIdx === cards.length - 1}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      ) : (
        /* ─── Browse Mode ─── */
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
          {cards.map((card: any) => {
            const diff = DIFF_COLORS[card.difficulty] || DIFF_COLORS.medium;
            const acc = card.times_reviewed > 0 ? Math.round((card.correct_count / card.times_reviewed) * 100) : null;
            return (
              <div key={card.id} className="card" style={{ padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ ...diff, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>{card.difficulty}</span>
                  {acc !== null && (
                    <span style={{ fontSize: 11, color: acc >= 70 ? "#10b981" : "#f59e0b", fontWeight: 600 }}>{acc}% accuracy</span>
                  )}
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", marginBottom: 8, lineHeight: 1.4 }}>{card.question}</p>
                <p style={{ fontSize: 12, color: "#64748b", lineHeight: 1.4, borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>{card.answer}</p>
                {card.topic && <p style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>#{card.topic}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
