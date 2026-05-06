"use client";
import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, FileText, Trash2, Eye, Clock, BookOpen,
  CheckCircle, AlertCircle, Loader2, Search, ChevronRight, X
} from "lucide-react";
import toast from "react-hot-toast";
import { documentsAPI } from "@/lib/api";
import { useDocumentStore } from "@/lib/store";
import { useRouter } from "next/navigation";

const SUBJECT_COLORS: Record<string, { bg: string; color: string }> = {
  DSA: { bg: "#f3f0ff", color: "#8b5cf6" },
  OS: { bg: "#ecfeff", color: "#06b6d4" },
  DBMS: { bg: "#fffbeb", color: "#d97706" },
  CN: { bg: "#ecfdf5", color: "#059669" },
  "AI/ML": { bg: "#fdf2f8", color: "#ec4899" },
  Mathematics: { bg: "#fff7ed", color: "#ea580c" },
  General: { bg: "#f8fafc", color: "#64748b" },
};

function formatSize(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const setSelectedDocument = useDocumentStore((s) => s.setSelectedDocument);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then((r) => r.data),
    refetchInterval: (data: any) =>
      Array.isArray(data) && data.some((d: any) => !d.is_processed) ? 3000 : false,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => documentsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document deleted");
    },
  });

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setUploading(true);
    try {
      await documentsAPI.upload(file);
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success(`"${file.name}" uploaded! Processing in background...`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  }, [qc]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    disabled: uploading,
  });

  const filtered = docs.filter((d: any) =>
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    (d.detected_subject || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: 32, maxWidth: 1000, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4, letterSpacing: "-0.03em" }}>
          Documents
        </h1>
        <p style={{ color: "#64748b", fontSize: 14 }}>
          Upload and manage your engineering PDFs
        </p>
      </div>

      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={`upload-zone ${isDragActive ? "active" : ""}`}
        style={{ marginBottom: 28 }}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <Loader2 size={36} color="#6366f1" className="animate-spin" />
            <p style={{ fontSize: 15, fontWeight: 600, color: "#6366f1" }}>Uploading...</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ width: 52, height: 52, background: "#eef2ff", borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Upload size={24} color="#6366f1" />
            </div>
            <div>
              <p style={{ fontWeight: 600, fontSize: 15, color: "#0f172a" }}>
                {isDragActive ? "Drop your PDF here" : "Drop PDF here or click to upload"}
              </p>
              <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 4 }}>Supports single PDF files • Max 50MB</p>
            </div>
          </div>
        )}
      </div>

      {/* Search */}
      {docs.length > 0 && (
        <div style={{ position: "relative", marginBottom: 20 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            className="input"
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer" }}>
              <X size={14} color="#94a3b8" />
            </button>
          )}
        </div>
      )}

      {/* Document List */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 88, borderRadius: 14 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <FileText size={44} color="#e2e8f0" style={{ margin: "0 auto 12px", display: "block" }} />
          <p style={{ fontWeight: 600, color: "#94a3b8" }}>
            {search ? "No documents match your search" : "No documents yet"}
          </p>
          <p style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>
            {!search && "Upload your first PDF above to get started"}
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <AnimatePresence>
            {filtered.map((doc: any) => {
              const subjectStyle = SUBJECT_COLORS[doc.detected_subject] || SUBJECT_COLORS.General;
              return (
                <motion.div
                  key={doc.id}
                  className="card"
                  style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 16 }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  layout
                >
                  {/* Icon */}
                  <div style={{ width: 44, height: 44, background: "#f8fafc", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <FileText size={20} color="#6366f1" />
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <p style={{ fontWeight: 600, fontSize: 14, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {doc.title}
                      </p>
                      {doc.detected_subject && (
                        <span style={{ ...subjectStyle, padding: "1px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                          {doc.detected_subject}
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 12, fontSize: 12, color: "#94a3b8" }}>
                      {doc.page_count > 0 && <span>{doc.page_count} pages</span>}
                      <span>{formatSize(doc.file_size)}</span>
                      <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div style={{ flexShrink: 0 }}>
                    {doc.is_processed ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "#10b981" }}>
                        <CheckCircle size={13} /> Ready
                      </span>
                    ) : (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "#f59e0b" }}>
                        <Loader2 size={13} className="animate-spin" /> Processing
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                    <button
                      onClick={() => {
                        setSelectedDocument(doc.id);
                        router.push("/dashboard/chat");
                      }}
                      className="btn-primary"
                      style={{ padding: "6px 12px", fontSize: 12 }}
                      disabled={!doc.is_processed}
                      title="Chat with this document"
                    >
                      <Eye size={13} /> Chat
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${doc.title}"?`)) deleteMutation.mutate(doc.id);
                      }}
                      style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fef2f2", color: "#ef4444", cursor: "pointer" }}
                      title="Delete document"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
