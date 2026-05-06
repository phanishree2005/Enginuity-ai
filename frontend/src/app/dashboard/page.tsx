"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileText, MessageSquare, Trophy, BarChart3, Upload,
  ArrowRight, Flame, Zap, Brain, BookOpen, Layers,
  TrendingUp, AlertCircle, Star
} from "lucide-react";
import { analyticsAPI } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

const SUBJECT_COLORS: Record<string, string> = {
  DSA: "#8b5cf6", OS: "#06b6d4", DBMS: "#f59e0b",
  CN: "#10b981", "AI/ML": "#ec4899", Mathematics: "#f97316", General: "#94a3b8"
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["analytics-dashboard"],
    queryFn: () => analyticsAPI.dashboard().then((r) => r.data),
    retry: false,
  });

  const stats = analytics?.stats || {};
  const xpHistory = analytics?.xp_history || [];
  const subjectsCovered = analytics?.subjects_covered || {};
  const recommendations = analytics?.recommendations || [];

  const quickActions = [
    { label: "Upload PDF", href: "/dashboard/documents", icon: Upload, color: "#6366f1", bg: "#eef2ff" },
    { label: "AI Chat", href: "/dashboard/chat", icon: MessageSquare, color: "#8b5cf6", bg: "#f3f0ff" },
    { label: "Take Quiz", href: "/dashboard/quiz", icon: Layers, color: "#f59e0b", bg: "#fffbeb" },
    { label: "Flashcards", href: "/dashboard/flashcards", icon: Star, color: "#10b981", bg: "#ecfdf5" },
    { label: "My Notes", href: "/dashboard/notes", icon: BookOpen, color: "#ec4899", bg: "#fdf2f8" },
    { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, color: "#3b82f6", bg: "#eff6ff" },
  ];

  return (
    <div style={{ padding: 32, maxWidth: 1100, margin: "0 auto" }}>
      {/* ─── Header ─── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 4 }}>
          Good {getGreeting()}, {user?.name?.split(" ")[0]} 👋
        </h1>
        <p style={{ color: "#64748b", fontSize: 14 }}>
          Ready to learn something new today? Your streak is going strong.
        </p>
      </div>

      {/* ─── XP + Streak Banner ─── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
          borderRadius: 16, padding: "20px 24px", marginBottom: 24,
          display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16,
        }}
      >
        <div>
          <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, marginBottom: 4 }}>Your Progress</p>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Flame size={20} color="#fbbf24" />
              <span style={{ color: "white", fontWeight: 800, fontSize: 22 }}>{user?.streak_count}</span>
              <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>day streak</span>
            </div>
            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.3)" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Zap size={18} color="#fbbf24" />
              <span style={{ color: "white", fontWeight: 800, fontSize: 22 }}>{user?.xp_points?.toLocaleString()}</span>
              <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>XP</span>
            </div>
            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.3)" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Trophy size={18} color="#fbbf24" />
              <span style={{ color: "white", fontWeight: 700, fontSize: 16, textTransform: "capitalize" }}>{user?.level}</span>
            </div>
          </div>
        </div>
        <Link href="/dashboard/analytics" style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "rgba(255,255,255,0.2)", color: "white",
          padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600,
          textDecoration: "none", transition: "background 0.2s",
        }}>
          View Analytics <ArrowRight size={14} />
        </Link>
      </motion.div>

      {/* ─── Stats Row ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Documents", value: isLoading ? "—" : stats.total_documents ?? 0, icon: FileText, color: "#6366f1", bg: "#eef2ff" },
          { label: "AI Messages", value: isLoading ? "—" : stats.total_messages ?? 0, icon: MessageSquare, color: "#8b5cf6", bg: "#f3f0ff" },
          { label: "Quizzes Taken", value: isLoading ? "—" : stats.total_quizzes ?? 0, icon: Trophy, color: "#f59e0b", bg: "#fffbeb" },
          { label: "Avg Score", value: isLoading ? "—" : `${stats.average_quiz_score ?? 0}%`, icon: TrendingUp, color: "#10b981", bg: "#ecfdf5" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            className="card"
            style={{ padding: 20 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
          >
            <div style={{ width: 36, height: 36, background: stat.bg, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
              <stat.icon size={18} color={stat.color} />
            </div>
            <p style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 2 }}>{stat.value}</p>
            <p style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20, marginBottom: 24 }}>
        {/* ─── Quick Actions ─── */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {quickActions.map((action) => (
              <Link key={action.label} href={action.href} style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                padding: "16px 12px", borderRadius: 12, background: action.bg,
                textDecoration: "none", transition: "transform 0.15s ease",
                border: `1px solid ${action.color}22`,
              }}
                className="card"
                onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
                onMouseLeave={e => (e.currentTarget.style.transform = "translateY(0)")}
              >
                <action.icon size={22} color={action.color} style={{ marginBottom: 8 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: action.color, textAlign: "center" }}>{action.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* ─── Subjects ─── */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Subjects Covered</h2>
          {Object.keys(subjectsCovered).length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <Brain size={32} color="#e2e8f0" style={{ margin: "0 auto 8px", display: "block" }} />
              <p style={{ fontSize: 13, color: "#94a3b8" }}>Upload a PDF to get started</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(subjectsCovered).map(([subject, count]) => (
                <div key={subject} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{
                    fontSize: 13, fontWeight: 600,
                    color: SUBJECT_COLORS[subject] || "#64748b",
                    background: (SUBJECT_COLORS[subject] || "#64748b") + "15",
                    padding: "2px 10px", borderRadius: 999,
                  }}>{subject}</span>
                  <span style={{ fontSize: 12, color: "#94a3b8" }}>{count as number} doc{(count as number) !== 1 ? "s" : ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ─── Weekly XP Chart ─── */}
      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Weekly XP Activity</h2>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 80 }}>
          {xpHistory.map((day: any, i: number) => {
            const maxXP = Math.max(...xpHistory.map((d: any) => d.xp || 0), 1);
            const height = Math.max((day.xp / maxXP) * 70, 4);
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{
                  width: "100%", height, borderRadius: 4,
                  background: day.xp > 0 ? "linear-gradient(180deg, #6366f1, #8b5cf6)" : "#f1f5f9",
                  transition: "height 0.4s ease",
                }} title={`${day.xp} XP`} />
                <span style={{ fontSize: 11, color: "#94a3b8" }}>{day.date}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── Recommendations ─── */}
      {recommendations.length > 0 && (
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            <Brain size={16} style={{ display: "inline", marginRight: 8, color: "#6366f1" }} />
            AI Recommendations
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recommendations.map((rec: string, i: number) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: 10,
                padding: "10px 14px", background: "#f8fafc", borderRadius: 10, fontSize: 13, color: "#374151",
              }}>
                <AlertCircle size={14} color="#6366f1" style={{ marginTop: 1, flexShrink: 0 }} />
                {rec}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
