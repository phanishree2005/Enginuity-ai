"use client";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, CheckCircle, XCircle, Trophy, Clock,
  ChevronRight, RotateCcw, AlertCircle, Loader2,
  BookOpen, Brain, Code2, GraduationCap
} from "lucide-react";
import toast from "react-hot-toast";
import { quizAPI, documentsAPI } from "@/lib/api";

type Question = {
  question: string;
  options?: string[];
  answer: string;
  explanation?: string;
  difficulty?: string;
  topic?: string;
  marks?: number;
};

export default function QuizPage() {
  const [step, setStep] = useState<"config" | "quiz" | "result">("config");
  const [config, setConfig] = useState({ document_id: 0, quiz_type: "mcq", difficulty: "medium", count: 10 });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then((r) => r.data),
  });
  const processedDocs = docs.filter((d: any) => d.is_processed);

  const generateQuiz = async () => {
    if (!config.document_id) { toast.error("Please select a document"); return; }
    setLoading(true);
    try {
      const { data } = await quizAPI.generate(config);
      setQuestions(data.questions || []);
      setAnswers({});
      setCurrent(0);
      setStartTime(Date.now());
      setStep("quiz");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to generate quiz");
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (ans: string) => {
    if (answers[current] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [current]: ans }));
  };

  const finishQuiz = async () => {
    const timeTaken = Math.round((Date.now() - startTime) / 1000);
    let correct = 0;
    const weakTopics: string[] = [];
    questions.forEach((q, i) => {
      const isCorrect = answers[i]?.trim().toLowerCase().includes(q.answer.toLowerCase().substring(0, 20).toLowerCase());
      if (isCorrect) correct++;
      else if (q.topic) weakTopics.push(q.topic);
    });

    const score = (correct / questions.length) * 100;
    try {
      await quizAPI.submit({
        document_id: config.document_id || undefined,
        quiz_type: config.quiz_type,
        score,
        total_questions: questions.length,
        correct_answers: correct,
        time_taken_seconds: timeTaken,
        weak_topics: [...new Set(weakTopics)],
      });
      toast.success(`Quiz completed! Score: ${score.toFixed(0)}%`);
    } catch {}
    setStep("result");
  };

  const q = questions[current];
  const totalAnswered = Object.keys(answers).length;

  // ─── Config Screen ───────────────────────────────────────────────────────
  if (step === "config") {
    return (
      <div style={{ padding: 32, maxWidth: 640, margin: "0 auto" }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 4 }}>Quiz & Exam Prep</h1>
          <p style={{ color: "#64748b", fontSize: 14 }}>Generate AI-powered questions from your documents</p>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Document */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>Document</label>
              <select
                value={config.document_id}
                onChange={(e) => setConfig({ ...config, document_id: Number(e.target.value) })}
                className="input"
                style={{ appearance: "none" }}
              >
                <option value={0}>Select a document...</option>
                {processedDocs.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>

            {/* Quiz Type */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 10 }}>Quiz Type</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                {[
                  { id: "mcq", label: "MCQ", icon: CheckCircle, desc: "Multiple choice" },
                  { id: "subjective", label: "Subjective", icon: BookOpen, desc: "2 & 10 mark answers" },
                  { id: "flashcard", label: "Flashcard", icon: Brain, desc: "Q&A pairs" },
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setConfig({ ...config, quiz_type: type.id })}
                    style={{
                      padding: "14px 10px", borderRadius: 12, cursor: "pointer", border: "1px solid",
                      borderColor: config.quiz_type === type.id ? "#6366f1" : "#e2e8f0",
                      background: config.quiz_type === type.id ? "#eef2ff" : "white",
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                      transition: "all 0.15s",
                    }}
                  >
                    <type.icon size={20} color={config.quiz_type === type.id ? "#6366f1" : "#94a3b8"} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: config.quiz_type === type.id ? "#6366f1" : "#374151" }}>{type.label}</span>
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>{type.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 10 }}>Difficulty</label>
              <div style={{ display: "flex", gap: 10 }}>
                {["easy", "medium", "hard"].map((d) => (
                  <button
                    key={d}
                    onClick={() => setConfig({ ...config, difficulty: d })}
                    style={{
                      flex: 1, padding: "8px 0", borderRadius: 8, cursor: "pointer",
                      border: "1px solid", textTransform: "capitalize",
                      fontFamily: "Inter, sans-serif", fontSize: 13, fontWeight: 600,
                      borderColor: config.difficulty === d
                        ? d === "easy" ? "#10b981" : d === "medium" ? "#f59e0b" : "#ef4444"
                        : "#e2e8f0",
                      color: config.difficulty === d
                        ? d === "easy" ? "#10b981" : d === "medium" ? "#f59e0b" : "#ef4444"
                        : "#64748b",
                      background: config.difficulty === d
                        ? d === "easy" ? "#ecfdf5" : d === "medium" ? "#fffbeb" : "#fef2f2"
                        : "white",
                    }}
                  >{d}</button>
                ))}
              </div>
            </div>

            {/* Count */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>
                Number of Questions: <strong>{config.count}</strong>
              </label>
              <input
                type="range" min={5} max={20} value={config.count}
                onChange={(e) => setConfig({ ...config, count: Number(e.target.value) })}
                style={{ width: "100%", accentColor: "#6366f1" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8" }}>
                <span>5</span><span>20</span>
              </div>
            </div>

            <button
              onClick={generateQuiz}
              disabled={loading || !config.document_id}
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center", padding: "13px" }}
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Generating Questions...</>
              ) : (
                <><Play size={16} /> Start Quiz</>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Result Screen ───────────────────────────────────────────────────────
  if (step === "result") {
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i]?.trim().toLowerCase().includes(q.answer.toLowerCase().substring(0, 20).toLowerCase())) correct++;
    });
    const score = (correct / questions.length) * 100;

    return (
      <div style={{ padding: 32, maxWidth: 640, margin: "0 auto", textAlign: "center" }}>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <div style={{
            width: 100, height: 100, borderRadius: 999, margin: "0 auto 20px",
            background: score >= 70 ? "#ecfdf5" : score >= 40 ? "#fffbeb" : "#fef2f2",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Trophy size={44} color={score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#ef4444"} />
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>{score.toFixed(0)}%</h2>
          <p style={{ color: "#64748b", marginBottom: 24 }}>
            {correct} / {questions.length} correct
            {score >= 70 ? " — Excellent work! 🎉" : score >= 40 ? " — Good effort! Keep practicing." : " — Review the material and try again."}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 24 }}>
            {[
              { label: "Correct", value: correct, color: "#10b981", bg: "#ecfdf5" },
              { label: "Wrong", value: questions.length - correct, color: "#ef4444", bg: "#fef2f2" },
              { label: "Score", value: `${score.toFixed(0)}%`, color: "#6366f1", bg: "#eef2ff" },
            ].map((s) => (
              <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: "16px 8px" }}>
                <p style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</p>
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>{s.label}</p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button onClick={() => { setStep("config"); setQuestions([]); }} className="btn-secondary">
              <RotateCcw size={14} /> New Quiz
            </button>
            <button onClick={() => setStep("quiz")} className="btn-primary">
              Review Answers
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ─── Quiz Screen ─────────────────────────────────────────────────────────
  return (
    <div style={{ padding: 32, maxWidth: 720, margin: "0 auto" }}>
      {/* Progress */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
            Question {current + 1} / {questions.length}
          </span>
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ fontSize: 13, color: "#94a3b8" }}>{totalAnswered} answered</span>
            {q?.difficulty && (
              <span style={{
                fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999,
                background: q.difficulty === "easy" ? "#ecfdf5" : q.difficulty === "hard" ? "#fef2f2" : "#fffbeb",
                color: q.difficulty === "easy" ? "#10b981" : q.difficulty === "hard" ? "#ef4444" : "#f59e0b",
              }}>{q.difficulty}</span>
            )}
          </div>
        </div>
        <div style={{ height: 4, background: "#f1f5f9", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${((current + 1) / questions.length) * 100}%`, background: "linear-gradient(90deg, #6366f1, #8b5cf6)", transition: "width 0.3s" }} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={current} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          <div className="card" style={{ padding: 28, marginBottom: 20 }}>
            {q?.topic && <span style={{ fontSize: 12, fontWeight: 600, color: "#6366f1", background: "#eef2ff", padding: "2px 10px", borderRadius: 999, display: "inline-block", marginBottom: 12 }}>{q.topic}</span>}
            <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5, marginBottom: 20 }}>{q?.question}</p>

            {/* MCQ Options */}
            {config.quiz_type === "mcq" && q?.options && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {q.options.map((opt, i) => {
                  const selected = answers[current] === opt;
                  const revealed = answers[current] !== undefined;
                  const isCorrect = opt.toLowerCase().includes(q.answer.toLowerCase().substring(0, 15).toLowerCase()) ||
                    q.answer.toLowerCase().startsWith(opt.charAt(0).toLowerCase());
                  return (
                    <button
                      key={i}
                      onClick={() => selectAnswer(opt)}
                      disabled={revealed}
                      style={{
                        padding: "12px 16px", borderRadius: 10, border: "2px solid", cursor: revealed ? "default" : "pointer",
                        textAlign: "left", fontFamily: "Inter, sans-serif", fontSize: 14, transition: "all 0.15s",
                        borderColor: revealed
                          ? isCorrect ? "#10b981" : selected ? "#ef4444" : "#e2e8f0"
                          : selected ? "#6366f1" : "#e2e8f0",
                        background: revealed
                          ? isCorrect ? "#ecfdf5" : selected ? "#fef2f2" : "white"
                          : selected ? "#eef2ff" : "white",
                        color: revealed
                          ? isCorrect ? "#10b981" : selected ? "#ef4444" : "#374151"
                          : "#374151",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ width: 24, height: 24, borderRadius: 999, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        {opt}
                        {revealed && isCorrect && <CheckCircle size={16} color="#10b981" style={{ marginLeft: "auto" }} />}
                        {revealed && selected && !isCorrect && <XCircle size={16} color="#ef4444" style={{ marginLeft: "auto" }} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Subjective / Flashcard */}
            {(config.quiz_type === "subjective" || config.quiz_type === "flashcard") && (
              <div>
                {answers[current] === undefined ? (
                  <button onClick={() => selectAnswer("revealed")} className="btn-secondary" style={{ width: "100%", justifyContent: "center" }}>
                    <BookOpen size={14} /> Show Answer
                  </button>
                ) : (
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
                    <p style={{ fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 8 }}>Model Answer:</p>
                    <p style={{ fontSize: 14, lineHeight: 1.6, color: "#374151" }}>{q?.answer}</p>
                    {q?.marks && <p style={{ fontSize: 12, color: "#6366f1", marginTop: 8, fontWeight: 600 }}>{q.marks} marks</p>}
                  </div>
                )}
              </div>
            )}

            {/* Explanation */}
            {answers[current] !== undefined && q?.explanation && (
              <div style={{ marginTop: 16, padding: "12px 14px", background: "#fffbeb", border: "1px solid #fef3c7", borderRadius: 10 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "#d97706", marginBottom: 4 }}>
                  <AlertCircle size={12} style={{ display: "inline", marginRight: 4 }} />Explanation
                </p>
                <p style={{ fontSize: 13, color: "#92400e", lineHeight: 1.5 }}>{q.explanation}</p>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button
          onClick={() => setCurrent(Math.max(0, current - 1))}
          disabled={current === 0}
          className="btn-secondary"
        >
          Previous
        </button>

        {current < questions.length - 1 ? (
          <button onClick={() => setCurrent(current + 1)} className="btn-primary">
            Next <ChevronRight size={14} />
          </button>
        ) : (
          <button onClick={finishQuiz} className="btn-primary" style={{ background: "#10b981" }}>
            <Trophy size={14} /> Finish Quiz
          </button>
        )}
      </div>
    </div>
  );
}
