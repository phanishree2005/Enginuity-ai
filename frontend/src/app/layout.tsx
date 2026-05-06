import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import QueryProvider from "@/providers/QueryProvider";

export const metadata: Metadata = {
  title: "Enginuity AI – Engineering Learning Assistant",
  description:
    "AI-powered learning platform for engineering students. Upload PDFs, chat with AI, generate quizzes, track your progress, and ace your exams.",
  keywords: ["engineering", "AI", "learning", "DSA", "DBMS", "OS", "PDF", "quiz", "flashcards"],
  openGraph: {
    title: "Enginuity AI",
    description: "Your AI-powered engineering learning companion",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                fontFamily: "'Inter', sans-serif",
                fontSize: "14px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              },
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
