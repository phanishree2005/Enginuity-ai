"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Plus, Trash2, Eye, FileText, Loader2,
  List, AlignLeft, GitBranch, BookMarked, Download
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { notesAPI, documentsAPI } from "@/lib/api";

const NOTE_TYPES = [
  { id: "bullet", label: "Bullet Notes", icon: List, desc: "Hierarchical bullet points", color: "#6366f1" },
  { id: "detailed", label: "Detailed Notes", icon: AlignLeft, desc: "Full comprehensive notes", color: "#8b5cf6" },
  { id: "mindmap", label: "Mind Map", icon: GitBranch, desc: "JSON mind map structure", color: "#06b6d4" },
  { id: "revision", label: "Revision Sheet", icon: BookMarked, desc: "Last-minute key points", color: "#f59e0b" },
];

export default function NotesPage() {
  const qc = useQueryClient();
  const [selectedNote, setSelectedNote] = useState<any>(null);
  const [generating, setGenerating] = useState(false);
  const [genConfig, setGenConfig] = useState({ document_id: 0, note_type: "bullet" });
  const [showGen, setShowGen] = useState(false);

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: () => notesAPI.list().then((r) => r.data),
  });

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsAPI.list().then((r) => r.data),
  });
  const processedDocs = docs.filter((d: any) => d.is_processed);

  const deleteNote = useMutation({
    mutationFn: (id: number) => notesAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      if (selectedNote) setSelectedNote(null);
      toast.success("Note deleted");
    },
  });

  const generateNote = async () => {
    if (!genConfig.document_id) { toast.error("Select a document"); return; }
    setGenerating(true);
    try {
      const { data } = await notesAPI.generate(genConfig);
      qc.invalidateQueries({ queryKey: ["notes"] });
      setSelectedNote(data);
      setShowGen(false);
      toast.success("Notes generated! ✨");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const downloadNote = (note: any) => {
    const blob = new Blob([note.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${note.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
      {/* ─── Sidebar ─── */}
      <div style={{ width: 300, borderRight: "1px solid #e2e8f0", display: "flex", flexDirection: "column", background: "white" }}>
        <div style={{ padding: "20px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <h1 style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 12 }}>Notes</h1>
          <button
            onClick={() => setShowGen(!showGen)}
            className="btn-primary"
            style={{ width: "100%", justifyContent: "center" }}
          >
            <Plus size={14} /> Generate Notes
          </button>
        </div>

        {/* Generator */}
        {showGen && (
          <div style={{ padding: 14, borderBottom: "1px solid #f1f5f9", background: "#f8fafc" }}>
            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Document</label>
              <select
                value={genConfig.document_id}
                onChange={(e) => setGenConfig({ ...genConfig, document_id: Number(e.target.value) })}
                style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13, fontFamily: "Inter, sans-serif", outline: "none" }}
              >
                <option value={0}>Select...</option>
                {processedDocs.map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>Note Type</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {NOTE_TYPES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setGenConfig({ ...genConfig, note_type: t.id })}
                    style={{
                      padding: "8px 6px", borderRadius: 8, border: "1px solid", cursor: "pointer",
                      borderColor: genConfig.note_type === t.id ? t.color : "#e2e8f0",
                      background: genConfig.note_type === t.id ? t.color + "15" : "white",
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                    }}
                  >
                    <t.icon size={14} color={genConfig.note_type === t.id ? t.color : "#94a3b8"} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: genConfig.note_type === t.id ? t.color : "#64748b" }}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={generateNote} disabled={generating} className="btn-primary" style={{ width: "100%", justifyContent: "center", padding: "9px" }}>
              {generating ? <><Loader2 size={13} className="animate-spin" /> Generating...</> : "Generate"}
            </button>
          </div>
        )}

        {/* Notes List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "10px 10px" }}>
          {isLoading ? (
            [1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 60, borderRadius: 10, marginBottom: 8 }} />)
          ) : notes.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 16px" }}>
              <FileText size={32} color="#e2e8f0" style={{ margin: "0 auto 8px", display: "block" }} />
              <p style={{ fontSize: 13, color: "#94a3b8" }}>No notes yet. Generate from a document!</p>
            </div>
          ) : (
            notes.map((note: any) => (
              <button
                key={note.id}
                onClick={async () => {
                  const { data } = await notesAPI.get(note.id);
                  setSelectedNote(data);
                }}
                style={{
                  width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 10, border: "1px solid",
                  borderColor: selectedNote?.id === note.id ? "#6366f1" : "transparent",
                  background: selectedNote?.id === note.id ? "#eef2ff" : "transparent",
                  cursor: "pointer", marginBottom: 4, transition: "all 0.15s", fontFamily: "Inter, sans-serif",
                }}
              >
                <p style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 3 }}>{note.title}</p>
                <p style={{ fontSize: 11, color: "#94a3b8" }}>
                  {note.note_type} · {new Date(note.created_at).toLocaleDateString()}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ─── Note Viewer ─── */}
      <div style={{ flex: 1, overflowY: "auto", padding: 32 }}>
        {selectedNote ? (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 4 }}>{selectedNote.title}</h2>
                <span style={{ fontSize: 12, background: "#eef2ff", color: "#6366f1", padding: "2px 10px", borderRadius: 999, fontWeight: 600 }}>
                  {selectedNote.note_type}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => downloadNote(selectedNote)} className="btn-secondary" style={{ padding: "8px 12px", fontSize: 13 }}>
                  <Download size={13} /> Export
                </button>
                <button
                  onClick={() => { if (confirm("Delete this note?")) deleteNote.mutate(selectedNote.id); }}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fef2f2", color: "#ef4444", cursor: "pointer" }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div className="card prose-ai" style={{ padding: 28 }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{selectedNote.content}</ReactMarkdown>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center", marginTop: "15vh" }}>
            <FileText size={48} color="#e2e8f0" style={{ margin: "0 auto 12px", display: "block" }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#94a3b8" }}>Select a note to view</h3>
            <p style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>Or generate new notes from your documents</p>
          </div>
        )}
      </div>
    </div>
  );
}
