"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Brain, BookOpen, Zap, BarChart3, MessageSquare,
  FileText, Trophy, ArrowRight, Check, Sparkles,
  Code2, FlaskConical, Layers
} from "lucide-react";

const features = [
  { icon: Brain, title: "RAG-Powered AI", desc: "Ask anything from your PDFs. Our AI retrieves exact context and gives precise answers.", color: "#6366f1" },
  { icon: MessageSquare, title: "Multi-Mode Chat", desc: "Switch between General, Exam, Interview, Coding, and Teaching modes.", color: "#8b5cf6" },
  { icon: Code2, title: "Coding Intelligence", desc: "Detect code blocks, explain line-by-line, dry run, and convert between languages.", color: "#06b6d4" },
  { icon: FlaskConical, title: "Exam Preparation", desc: "Auto-generate 2-mark & 10-mark answers, important questions, and revision notes.", color: "#f59e0b" },
  { icon: BookOpen, title: "Smart Flashcards", desc: "AI-generated spaced-repetition flashcards with difficulty tracking.", color: "#10b981" },
  { icon: BarChart3, title: "Learning Analytics", desc: "Track your time, topics, weak areas, and get personalized recommendations.", color: "#ec4899" },
  { icon: Trophy, title: "Streak & XP System", desc: "Daily streaks, XP points, levels, and badges to keep you motivated.", color: "#f97316" },
  { icon: Layers, title: "Subject Detection", desc: "Automatically detects DSA, OS, DBMS, CN, AI/ML, and adapts explanations.", color: "#6366f1" },
];

const subjects = [
  { name: "DSA", color: "#8b5cf6", bg: "#f3f0ff", desc: "Data Structures & Algorithms" },
  { name: "OS", color: "#06b6d4", bg: "#ecfeff", desc: "Operating Systems" },
  { name: "DBMS", color: "#f59e0b", bg: "#fffbeb", desc: "Database Management" },
  { name: "CN", color: "#10b981", bg: "#ecfdf5", desc: "Computer Networks" },
  { name: "AI/ML", color: "#ec4899", bg: "#fdf2f8", desc: "Machine Learning & AI" },
  { name: "Math", color: "#f97316", bg: "#fff7ed", desc: "Engineering Mathematics" },
];

const steps = [
  { step: "01", title: "Upload your PDF", desc: "Drop any textbook, notes, or paper. We support multi-PDF cross-querying." },
  { step: "02", title: "AI processes it", desc: "We extract, chunk, embed, and store your document in a vector database." },
  { step: "03", title: "Start learning", desc: "Chat, quiz, generate notes, or let our AI teach you step-by-step." },
];

export default function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", background: "white" }}>
      {/* ─── Navbar ─── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(255,255,255,0.9)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid #e2e8f0", padding: "0 24px",
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={18} color="white" />
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.03em" }}>Enginuity AI</span>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <Link href="/auth/login" style={{ padding: "8px 18px", borderRadius: 8, fontSize: 14, fontWeight: 500, color: "#475569", textDecoration: "none" }}>
              Sign in
            </Link>
            <Link href="/auth/register" className="btn-primary" style={{ padding: "8px 18px", fontSize: 14 }}>
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section style={{ padding: "80px 24px 60px", textAlign: "center" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "#eef2ff", color: "#6366f1", borderRadius: 999,
              padding: "6px 16px", fontSize: 13, fontWeight: 600, marginBottom: 28,
              border: "1px solid #c7d2fe"
            }}>
              <Sparkles size={13} /> AI-Powered Engineering Learning Platform
            </div>

            <h1 style={{ fontSize: "clamp(36px, 5vw, 60px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.04em", marginBottom: 20 }}>
              Learn Engineering
              <span style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}> Smarter</span>
              <br />with RAG-Powered AI
            </h1>

            <p style={{ fontSize: 18, color: "#475569", lineHeight: 1.7, marginBottom: 36, maxWidth: 600, margin: "0 auto 36px" }}>
              Upload your PDFs. Our AI explains, quizzes, generates notes, and tracks your progress.
              Built for DSA, OS, DBMS, CN, AI/ML and more.
            </p>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/auth/register" className="btn-primary" style={{ fontSize: 16, padding: "12px 28px" }}>
                Start Learning Free <ArrowRight size={16} />
              </Link>
              <Link href="/auth/login" className="btn-secondary" style={{ fontSize: 16, padding: "12px 28px" }}>
                Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Subject Badges ─── */}
      <section style={{ padding: "20px 24px 60px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <p style={{ textAlign: "center", fontSize: 13, color: "#94a3b8", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>
            Supports All Engineering Subjects
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            {subjects.map((s) => (
              <div key={s.name} style={{
                display: "flex", alignItems: "center", gap: 8,
                background: s.bg, border: `1px solid ${s.color}22`,
                borderRadius: 999, padding: "8px 18px",
              }}>
                <span style={{ fontWeight: 700, color: s.color, fontSize: 14 }}>{s.name}</span>
                <span style={{ color: "#64748b", fontSize: 13 }}>{s.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── How It Works ─── */}
      <section style={{ padding: "60px 24px", background: "#f8fafc" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: 32, fontWeight: 800, marginBottom: 8, letterSpacing: "-0.03em" }}>
            How It Works
          </h2>
          <p style={{ textAlign: "center", color: "#64748b", marginBottom: 48 }}>Three steps to transform your study material</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
            {steps.map((step, i) => (
              <motion.div
                key={step.step}
                className="card"
                style={{ padding: 28 }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <div style={{ fontSize: 40, fontWeight: 900, color: "#e2e8f0", marginBottom: 12, letterSpacing: "-0.05em" }}>{step.step}</div>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{step.title}</h3>
                <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features Grid ─── */}
      <section style={{ padding: "80px 24px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: 32, fontWeight: 800, marginBottom: 8, letterSpacing: "-0.03em" }}>
            Everything You Need to Excel
          </h2>
          <p style={{ textAlign: "center", color: "#64748b", marginBottom: 52 }}>A complete learning ecosystem in one platform</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="card"
                style={{ padding: 24 }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
              >
                <div style={{
                  width: 44, height: 44,
                  background: f.color + "15",
                  borderRadius: 12,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 14,
                }}>
                  <f.icon size={22} color={f.color} />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{f.title}</h3>
                <p style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section style={{ padding: "80px 24px", background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
          <h2 style={{ fontSize: 36, fontWeight: 800, color: "white", marginBottom: 16, letterSpacing: "-0.03em" }}>
            Ready to Ace Your Exams?
          </h2>
          <p style={{ color: "rgba(255,255,255,0.8)", marginBottom: 32, fontSize: 16 }}>
            Join engineering students using Enginuity AI to study smarter, not harder.
          </p>
          <Link href="/auth/register" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "white", color: "#6366f1",
            padding: "14px 32px", borderRadius: 10,
            fontWeight: 700, fontSize: 16, textDecoration: "none",
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}>
            Get Started Free <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer style={{ padding: "32px 24px", borderTop: "1px solid #e2e8f0", background: "white" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={16} color="#6366f1" />
            <span style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>Enginuity AI</span>
          </div>
          <p style={{ color: "#94a3b8", fontSize: 13 }}>© 2025 Enginuity AI. Built for engineering students.</p>
        </div>
      </footer>
    </div>
  );
}
