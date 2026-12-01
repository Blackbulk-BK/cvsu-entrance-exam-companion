"use client";

import React, { useMemo, useState } from "react";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Camera, Plus, Save, Search, Trash2 } from "lucide-react";

export interface NoteRecord {
  id: string;
  title: string;
  category_slug: string | null;
  content_markdown: string;
  tags: string[];
  highlights: string[];
  is_shared: boolean;
  updated_at: string;
}

export interface AttachmentRecord {
  id: string;
  note_id: string;
  file_name: string;
  storage_path: string;
  ocr_verified_text: string | null;
  ai_summary: string | null;
  key_terms: string[];
}

export function NotesClient({
  userId,
  initialNotes,
  initialAttachments,
}: {
  userId: string;
  initialNotes: NoteRecord[];
  initialAttachments: AttachmentRecord[];
}) {
  const [notes, setNotes] = useState<NoteRecord[]>(initialNotes);
  const [attachments, setAttachments] = useState<AttachmentRecord[]>(initialAttachments);
  const [activeId, setActiveId] = useState<string>(initialNotes[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState(initialNotes[0]?.title ?? "");
  const [catSlug, setCatSlug] = useState(initialNotes[0]?.category_slug ?? "numerical");
  const [content, setContent] = useState(initialNotes[0]?.content_markdown ?? "");
  const [tagsText, setTagsText] = useState((initialNotes[0]?.tags ?? []).join(", "));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  // OCR draft state
  const [ocrDraft, setOcrDraft] = useState<{
    fileName: string;
    mimeType: string;
    byteSize: number;
    storagePath: string;
    extractedText: string;
    summary: string;
    keyTerms: string[];
  } | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter(
      (n) =>
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content_markdown.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [notes, search]);

  const selectNote = (n: NoteRecord) => {
    setActiveId(n.id);
    setTitle(n.title);
    setCatSlug(n.category_slug ?? "numerical");
    setContent(n.content_markdown);
    setTagsText(n.tags.join(", "));
    setStatusMsg(null);
  };

  const createNewNote = async () => {
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("notes")
      .insert({
        user_id: userId,
        title: "Untitled Study Note",
        category_slug: "numerical",
        content_markdown: "",
      })
      .select("*")
      .single();
    if (data) {
      const n = data as NoteRecord;
      setNotes((prev) => [n, ...prev]);
      selectNote(n);
    }
  };

  const saveNote = async () => {
    if (!activeId) return;
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const supabase = createBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("notes")
      .update({
        title: title.trim() || "Untitled Study Note",
        category_slug: catSlug,
        content_markdown: content,
        tags,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeId)
      .select("*")
      .single();

    if (!error && data) {
      setNotes((prev) => prev.map((n) => (n.id === activeId ? (data as NoteRecord) : n)));
      setStatusMsg("Note saved privately.");
    }
  };

  const deleteNote = async (id: string) => {
    const supabase = createBrowserSupabaseClient();
    await supabase.from("notes").delete().eq("id", id);
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (activeId === id) {
      if (remaining[0]) selectNote(remaining[0]);
      else {
        setActiveId("");
        setTitle("");
        setContent("");
      }
    }
  };

  const handleScanPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setStatusMsg("Upload a JPEG, PNG, or WebP photo for Note Scanner.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatusMsg("Image must be 10 MB or smaller.");
      return;
    }

    setScanning(true);
    setStatusMsg(null);
    try {
      // 1. Store original image privately in Supabase Storage (never discarded!)
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "note-scans");
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) {
        setStatusMsg(upData.error || "Private image upload failed.");
        return;
      }

      // 2. Read base64 for multimodal Gemini OCR
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const str = String(reader.result);
          resolve(str.split(",")[1] ?? "");
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ocr_analyze",
          imageBase64: { mimeType: file.type, data: base64 },
        }),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        setStatusMsg(aiData.error || "OCR analysis unavailable, but your original photo was saved privately.");
        return;
      }

      const parsed = JSON.parse(aiData.text) as {
        extractedText: string;
        summary: string;
        keyTerms: string[];
      };

      setOcrDraft({
        fileName: upData.fileName,
        mimeType: upData.mimeType,
        byteSize: upData.byteSize,
        storagePath: upData.storagePath,
        extractedText: parsed.extractedText ?? "",
        summary: parsed.summary ?? "",
        keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
      });
    } catch {
      setStatusMsg("Failed to process image scan.");
    } finally {
      setScanning(false);
    }
  };

  const commitOcrDraft = async () => {
    if (!ocrDraft || !activeId) return;
    const supabase = createBrowserSupabaseClient();
    const { data: att } = await supabase
      .from("note_attachments")
      .insert({
        note_id: activeId,
        user_id: userId,
        file_name: ocrDraft.fileName,
        mime_type: ocrDraft.mimeType,
        byte_size: ocrDraft.byteSize,
        storage_path: ocrDraft.storagePath,
        ocr_raw_text: ocrDraft.extractedText,
        ocr_verified_text: ocrDraft.extractedText,
        ai_summary: ocrDraft.summary,
        key_terms: ocrDraft.keyTerms,
      })
      .select("id, note_id, file_name, storage_path, ocr_verified_text, ai_summary, key_terms")
      .single();

    if (att) {
      setAttachments((prev) => [att as AttachmentRecord, ...prev]);
    }

    const appended = `${content ? `${content}\n\n` : ""}### Scanned Note (${ocrDraft.fileName})\n${ocrDraft.extractedText}\n\n**AI Summary:** ${ocrDraft.summary}\n**Key Terms:** ${ocrDraft.keyTerms.join(", ")}`;
    setContent(appended);
    setOcrDraft(null);
    setStatusMsg("Verified OCR text & original image saved together. Click Save Note to persist markdown.");
  };

  const noteAttachments = attachments.filter((a) => a.note_id === activeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Private Notes &amp; Multimodal OCR
          </p>
          <h1 className="text-2xl font-bold">My Notes &amp; AI Note Scanner</h1>
        </div>
        <button type="button" onClick={createNewNote} className="btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>New Note</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Notes Sidebar */}
        <div className="surface-card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search notes or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          {filteredNotes.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No notes yet. Click New Note to start.</p>
          ) : (
            <ul className="space-y-1.5">
              {filteredNotes.map((n) => (
                <li key={n.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectNote(n)}
                    className={`flex-1 rounded px-2.5 py-2 text-left text-xs ${
                      n.id === activeId
                        ? "bg-[var(--bg-tint)] font-semibold text-[var(--brand-primary)]"
                        : "hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    <p className="truncate">{n.title}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{n.category_slug ?? "general"}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(n.id)}
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Editor & Scanner */}
        <div className="surface-card p-5 lg:col-span-2 space-y-4">
          {activeId ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Note title"
                  className="input-field text-sm font-semibold"
                />
                <select
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  className="input-field text-sm"
                >
                  {CURRICULUM_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma-separated, e.g., decimals, shortcuts)"
                className="input-field text-xs"
              />

              <textarea
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write markdown notes, headings, worked examples, or scanned transcriptions..."
                className="input-field font-mono text-xs"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="btn-secondary flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs">
                  <Camera className="h-3.5 w-3.5" />
                  <span>{scanning ? "Scanning photo..." : "Scan Handwritten/Printed Note Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={scanning}
                    onChange={handleScanPhoto}
                  />
                </label>

                <button type="button" onClick={saveNote} className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-xs">
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Note</span>
                </button>
              </div>

              {statusMsg && <p className="text-xs text-[var(--brand-primary)]">{statusMsg}</p>}

              {ocrDraft && (
                <div className="rounded-md border border-[var(--brand-primary)] bg-[var(--bg-tint)] p-4 space-y-3">
                  <h3 className="text-sm font-semibold">Review Extracted OCR Text Before Saving</h3>
                  <textarea
                    rows={5}
                    value={ocrDraft.extractedText}
                    onChange={(e) => setOcrDraft({ ...ocrDraft, extractedText: e.target.value })}
                    className="input-field text-xs"
                  />
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>AI Summary:</strong> {ocrDraft.summary}
                  </p>
                  <button type="button" onClick={commitOcrDraft} className="btn-primary px-3 py-1.5 text-xs">
                    Confirm &amp; Insert Into Note (Keeps Original Image)
                  </button>
                </div>
              )}

              {noteAttachments.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Private Original Image Scans ({noteAttachments.length})
                  </p>
                  <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                    {noteAttachments.map((a) => (
                      <li key={a.id}>
                        • {a.file_name} (stored privately at <code>{a.storage_path}</code>)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Create or select a note to edit or scan handwritten notes.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
