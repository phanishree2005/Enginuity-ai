"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LayoutDashboard, FileText, MessageSquare, BookOpen,
  Layers, BarChart3, LogOut, Sparkles, Flame, Star, Zap
} from "lucide-react";
import { useAuthStore } from "@/lib/store";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/documents", label: "Documents", icon: FileText },
  { href: "/dashboard/chat", label: "AI Chat", icon: MessageSquare },
  { href: "/dashboard/quiz", label: "Quiz & Exam", icon: Layers },
  { href: "/dashboard/notes", label: "Notes", icon: BookOpen },
  { href: "/dashboard/flashcards", label: "Flashcards", icon: Star },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) return null;

  const xpForLevel = { beginner: 1000, intermediate: 5000, advanced: 10000, expert: 99999 };
  const currentLevelXP = xpForLevel[user.level as keyof typeof xpForLevel] || 1000;
  const xpPct = Math.min((user.xp_points / currentLevelXP) * 100, 100);

  const levelColors: Record<string, string> = {
    beginner: "#10b981", intermediate: "#3b82f6",
    advanced: "#8b5cf6", expert: "#f59e0b"
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: "#f8fafc" }}>
      {/* ─── Sidebar ─── */}
      <aside style={{
        width: 240, background: "white", borderRight: "1px solid #e2e8f0",
        display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto",
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <div style={{
              width: 34, height: 34, background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Sparkles size={16} color="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a", letterSpacing: "-0.02em" }}>
              Enginuity AI
            </span>
          </Link>
        </div>

        {/* User Card */}
        <div style={{ padding: "14px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 999,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white", fontWeight: 700, fontSize: 14, flexShrink: 0,
            }}>
              {user.name[0].toUpperCase()}
            </div>
            <div style={{ overflow: "hidden" }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user.name}
              </p>
              <span style={{
                fontSize: 11, fontWeight: 600, textTransform: "capitalize",
                color: levelColors[user.level] || "#6366f1",
              }}>
                {user.level}
              </span>
            </div>
          </div>

          {/* XP Bar */}
          <div style={{ marginBottom: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>
                <Zap size={10} style={{ display: "inline", marginRight: 3, color: "#f59e0b" }} />
                {user.xp_points.toLocaleString()} XP
              </span>
              <span style={{ fontSize: 11, color: "#94a3b8" }}>{Math.round(xpPct)}%</span>
            </div>
            <div className="xp-bar">
              <div className="xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
          </div>

          {/* Streak */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Flame size={13} color="#f97316" />
            <span style={{ fontSize: 12, fontWeight: 600, color: "#f97316" }}>
              {user.streak_count} day streak
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 10px" }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${isActive ? "active" : ""}`}
                style={{ marginBottom: 2 }}
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: "12px 10px", borderTop: "1px solid #f1f5f9" }}>
          <button
            onClick={() => { logout(); router.push("/"); }}
            className="sidebar-link"
            style={{ width: "100%", border: "none", background: "none", color: "#ef4444" }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <main style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          style={{ flex: 1 }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
