"use client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart3, FileText, MessageSquare, Trophy, Flame,
  Zap, TrendingUp, AlertCircle, BookOpen, Target, Star
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { analyticsAPI } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

const SUBJECT_COLORS = ["#6366f1", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#ec4899", "#f97316"];

const LEVEL_INFO = {
  beginner: { next: "intermediate", xpNeeded: 1000, color: "#10b981" },
  intermediate: { next: "advanced", xpNeeded: 5000, color: "#3b82f6" },
  advanced: { next: "expert", xpNeeded: 10000, color: "#8b5cf6" },
  expert: { next: null, xpNeeded: null, color: "#f59e0b" },
};

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ["analytics-dashboard"],
    queryFn: () => analyticsAPI.dashboard().then((r) => r.data),
    retry: false,
  });

  const stats = data?.stats || {};
  const xpHistory = data?.xp_history || [];
  const subjectsCovered = data?.subjects_covered || {};
  const weakAreas = data?.weak_areas || [];
  const recommendations = data?.recommendations || [];

  const levelInfo = LEVEL_INFO[user?.level as keyof typeof LEVEL_INFO] || LEVEL_INFO.beginner;
  const xpProgress = levelInfo.xpNeeded
    ? Math.min(((user?.xp_points || 0) / levelInfo.xpNeeded) * 100, 100)
    : 100;

  const subjectPieData = Object.entries(subjectsCovered).map(([name, value]) => ({ name, value }));

  return (
    <div style={{ padding: 32, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 4 }}>Analytics</h1>
        <p style={{ color: "#64748b", fontSize: 14 }}>Track your learning progress and insights</p>
      </div>

      {/* ─── Level + XP Card ─── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
        style={{ padding: 24, marginBottom: 24, display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}
      >
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: levelInfo.color + "20", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Trophy size={22} color={levelInfo.color} />
            </div>
            <div>
              <p style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>Current Level</p>
              <p style={{ fontSize: 20, fontWeight: 800, textTransform: "capitalize", color: levelInfo.color }}>{user?.level}</p>
            </div>
          </div>
          {levelInfo.next && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: "#64748b" }}>Progress to {levelInfo.next}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: levelInfo.color }}>{user?.xp_points?.toLocaleString()} / {levelInfo.xpNeeded?.toLocaleString()} XP</span>
              </div>
              <div className="xp-bar">
                <div className="xp-fill" style={{ width: `${xpProgress}%`, background: `linear-gradient(90deg, ${levelInfo.color}, ${levelInfo.color}aa)` }} />
              </div>
            </>
          )}
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          {[
            { label: "Day Streak", value: user?.streak_count, icon: Flame, color: "#f97316" },
            { label: "Total XP", value: user?.xp_points?.toLocaleString(), icon: Zap, color: "#f59e0b" },
            { label: "Streak Freeze", value: user?.streak_freeze, icon: Star, color: "#6366f1" },
          ].map((item) => (
            <div key={item.label} style={{ textAlign: "center" }}>
              <div style={{ width: 44, height: 44, background: item.color + "15", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 6px" }}>
                <item.icon size={20} color={item.color} />
              </div>
              <p style={{ fontSize: 20, fontWeight: 800, color: item.color }}>{item.value}</p>
              <p style={{ fontSize: 11, color: "#94a3b8" }}>{item.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ─── Stats Row ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Documents", value: stats.total_documents ?? 0, icon: FileText, color: "#6366f1", bg: "#eef2ff" },
          { label: "AI Messages", value: stats.total_messages ?? 0, icon: MessageSquare, color: "#8b5cf6", bg: "#f3f0ff" },
          { label: "Quizzes Taken", value: stats.total_quizzes ?? 0, icon: BarChart3, color: "#f59e0b", bg: "#fffbeb" },
          { label: "Avg Score", value: `${stats.average_quiz_score ?? 0}%`, icon: TrendingUp, color: "#10b981", bg: "#ecfdf5" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            className="card"
            style={{ padding: 18 }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <div style={{ width: 34, height: 34, background: stat.bg, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
              <stat.icon size={16} color={stat.color} />
            </div>
            <p style={{ fontSize: 22, fontWeight: 800 }}>{isLoading ? "—" : stat.value}</p>
            <p style={{ fontSize: 12, color: "#94a3b8" }}>{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* ─── Weekly XP Chart ─── */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Weekly XP Activity</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={xpHistory} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12, fontFamily: "Inter" }}
                formatter={(v: any) => [`${v} XP`, "Earned"]}
              />
              <Bar dataKey="xp" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* ─── Subjects Pie ─── */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Subjects</h2>
          {subjectPieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={subjectPieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" paddingAngle={3}>
                    {subjectPieData.map((_, i) => (
                      <Cell key={i} fill={SUBJECT_COLORS[i % SUBJECT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
                {subjectPieData.slice(0, 4).map((item, i) => (
                  <div key={item.name} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: SUBJECT_COLORS[i % SUBJECT_COLORS.length], flexShrink: 0 }} />
                    <span style={{ color: "#374151", flex: 1 }}>{item.name}</span>
                    <span style={{ color: "#94a3b8" }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 13 }}>
              Upload documents to see subject breakdown
            </div>
          )}
        </div>
      </div>

      {/* ─── Weak Areas + Recommendations ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            <Target size={15} style={{ display: "inline", marginRight: 6, color: "#ef4444" }} />
            Weak Areas
          </h2>
          {weakAreas.length === 0 ? (
            <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", padding: "16px 0" }}>
              Take some quizzes to identify weak areas
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {weakAreas.map(([topic, count]: [string, number]) => (
                <div key={topic} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "#fef2f2", borderRadius: 8 }}>
                  <span style={{ fontSize: 13, color: "#374151" }}>{topic}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#ef4444", background: "#fee2e2", padding: "1px 8px", borderRadius: 999 }}>
                    missed {count}×
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            <BookOpen size={15} style={{ display: "inline", marginRight: 6, color: "#6366f1" }} />
            Recommendations
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recommendations.map((rec: string, i: number) => (
              <div key={i} style={{ display: "flex", gap: 8, padding: "10px 12px", background: "#f8fafc", borderRadius: 10, fontSize: 13, color: "#374151" }}>
                <AlertCircle size={14} color="#6366f1" style={{ marginTop: 1, flexShrink: 0 }} />
                {rec}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
