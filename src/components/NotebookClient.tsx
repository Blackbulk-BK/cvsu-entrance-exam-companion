"use client";

import React, { useMemo, useState } from "react";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { SpeakButton } from "@/components/SpeakButton";
import { Bookmark, Plus, Search, Sparkles, Trash2 } from "lucide-react";

export interface NotebookRecord {
  id: string;
  title: string;
  category_slug: string | null;
}

export interface NotebookSourceRecord {
  id: string;
  notebook_id: string;
  title: string;
  source_kind: string;
  content_text: string;
  tags: string[];
  bookmarked: boolean;
}

export function NotebookClient({
  userId,
  initialNotebooks,
  initialSources,
}: {
  userId: string;
  initialNotebooks: NotebookRecord[];
  initialSources: NotebookSourceRecord[];
}) {
  const [notebooks, setNotebooks] = useState<NotebookRecord[]>(initialNotebooks);
  const [sources, setSources] = useState<NotebookSourceRecord[]>(initialSources);
  const [selectedId, setSelectedId] = useState<string>(initialNotebooks[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");
  const [newCat, setNewCat] = useState("numerical");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [qaPrompt, setQaPrompt] = useState("");
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const activeSources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sources.filter(
      (s) =>
        s.notebook_id === selectedId &&
        (!q || s.title.toLowerCase().includes(q) || s.content_text.toLowerCase().includes(q))
    );
  }, [sources, selectedId, searchQuery]);

  const createNotebook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("notebooks")
      .insert({ user_id: userId, title: newTitle.trim(), category_slug: newCat })
      .select("id, title, category_slug")
      .single();
    if (data) {
      const nb = data as NotebookRecord;
      setNotebooks((prev) => [nb, ...prev]);
      setSelectedId(nb.id);
      setNewTitle("");
    }
  };

  const deleteNotebook = async (id: string) => {
    const supabase = createBrowserSupabaseClient();
    await supabase.from("notebooks").delete().eq("id", id);
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
    setSources((prev) => prev.filter((s) => s.notebook_id !== id));
    if (selectedId === id) setSelectedId("");
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !sourceTitle.trim() || !sourceContent.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("notebook_sources")
      .insert({
        notebook_id: selectedId,
        user_id: userId,
        title: sourceTitle.trim(),
        source_kind: "note",
        content_text: sourceContent.trim(),
      })
      .select("id, notebook_id, title, source_kind, content_text, tags, bookmarked")
      .single();
    if (data) {
      setSources((prev) => [data as NotebookSourceRecord, ...prev]);
      setSourceTitle("");
      setSourceContent("");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "notebook");
    const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok) {
      setAiOutput(uploadData.error || "Upload failed.");
      return;
    }

    let extractedText = `Uploaded file: ${file.name}`;
    if (file.type === "text/plain" || file.type === "text/markdown") {
      extractedText = await file.text();
    }

    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("notebook_sources")
      .insert({
        notebook_id: selectedId,
        user_id: userId,
        title: file.name,
        source_kind: "document",
        content_text: extractedText,
        storage_path: uploadData.storagePath,
      })
      .select("id, notebook_id, title, source_kind, content_text, tags, bookmarked")
      .single();

    if (data) {
      setSources((prev) => [data as NotebookSourceRecord, ...prev]);
    }
  };

  const toggleBookmark = async (src: NotebookSourceRecord) => {
    const supabase = createBrowserSupabaseClient();
    const next = !src.bookmarked;
    await supabase.from("notebook_sources").update({ bookmarked: next }).eq("id", src.id);
    setSources((prev) => prev.map((s) => (s.id === src.id ? { ...s, bookmarked: next } : s)));
  };

  const runGroundedAi = async (action: "notebook_qa" | "notebook_tool", toolKind?: string) => {
    if (activeSources.length === 0) {
      setAiOutput("Add at least one source to this notebook before running source-grounded AI.");
      return;
    }
    setLoading(true);
    setAiOutput(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          toolKind,
          prompt: qaPrompt,
          sources: activeSources.map((s) => ({ title: s.title, content: s.content_text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiOutput(data.error || "AI Notebook request failed.");
        return;
      }
      setAiOutput(data.text);
      setAiMeta(`${data.sourceLabel} • ${data.provider} (${data.model})`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Source-Grounded Study Workspace
        </p>
        <h1 className="text-2xl font-bold">AI Notebook</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Notebooks List */}
        <div className="surface-card p-4 space-y-4">
          <h2 className="text-sm font-semibold">Notebooks</h2>
          <form onSubmit={createNotebook} className="space-y-2">
            <input
              type="text"
              placeholder="New notebook title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="input-field text-xs"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="input-field text-xs"
            >
              {CURRICULUM_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortTitle}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-primary flex w-full items-center justify-center gap-1 py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Create Notebook</span>
            </button>
          </form>

          <ul className="space-y-1.5">
            {notebooks.map((nb) => (
              <li key={nb.id} className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedId(nb.id)}
                  className={`flex-1 rounded px-2.5 py-1.5 text-left text-xs ${
                    nb.id === selectedId
                      ? "bg-[var(--bg-tint)] font-semibold text-[var(--brand-primary)]"
                      : "hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  {nb.title}
                </button>
                <button
                  type="button"
                  onClick={() => deleteNotebook(nb.id)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                  aria-label="Delete notebook"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Sources & Grounded Q&A */}
        <div className="lg:col-span-3 space-y-4">
          {selectedId ? (
            <>
              <div className="surface-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Add Source or Upload Document</h2>
                  <label className="btn-secondary cursor-pointer px-3 py-1 text-xs">
                    Upload File (TXT/MD/PDF)
                    <input type="file" accept=".txt,.md,.pdf,image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                </div>
                <form onSubmit={addSource} className="space-y-2">
                  <input
                    type="text"
                    placeholder="Source title (e.g., Cube Folding Opposite-Face Notes)"
                    value={sourceTitle}
                    onChange={(e) => setSourceTitle(e.target.value)}
                    className="input-field text-xs"
                  />
                  <textarea
                    rows={3}
                    placeholder="Paste study excerpts, formulas, or personal notes..."
                    value={sourceContent}
                    onChange={(e) => setSourceContent(e.target.value)}
                    className="input-field text-xs"
                  />
                  <button type="submit" className="btn-primary px-3 py-1.5 text-xs">
                    Save Source to Notebook
                  </button>
                </form>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Sources Panel */}
                <div className="surface-card p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="Search sources in this notebook..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  {activeSources.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No sources added yet.</p>
                  ) : (
                    <ul className="space-y-2 max-h-80 overflow-y-auto">
                      {activeSources.map((src) => (
                        <li key={src.id} className="rounded border border-[var(--border-subtle)] p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between font-semibold">
                            <span>{src.title}</span>
                            <button type="button" onClick={() => toggleBookmark(src)}>
                              <Bookmark
                                className={`h-3.5 w-3.5 ${
                                  src.bookmarked ? "fill-[var(--accent-gold)] text-[var(--accent-gold)]" : "text-[var(--text-muted)]"
                                }`}
                              />
                            </button>
                          </div>
                          <p className="line-clamp-3 text-[var(--text-secondary)]">{src.content_text}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Grounded AI Tools & Q&A */}
                <div className="surface-card p-4 space-y-3">
                  <h2 className="text-sm font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span>Source-Grounded AI Studio</span>
                  </h2>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Summary & Key Takeaways",
                      "Definitions Glossary",
                      "Comparison Table",
                      "Mind-Map Outline",
                      "Practice Exercises",
                    ].map((tool) => (
                      <button
                        key={tool}
                        type="button"
                        disabled={loading}
                        onClick={() => runGroundedAi("notebook_tool", tool)}
                        className="btn-secondary px-2.5 py-1 text-[11px]"
                      >
                        {tool}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ask a question grounded in your sources..."
                      value={qaPrompt}
                      onChange={(e) => setQaPrompt(e.target.value)}
                      className="input-field text-xs"
                    />
                    <button
                      type="button"
                      disabled={loading || !qaPrompt.trim()}
                      onClick={() => runGroundedAi("notebook_qa")}
                      className="btn-primary px-3 py-1.5 text-xs shrink-0"
                    >
                      {loading ? "..." : "Ask"}
                    </button>
                  </div>

                  {aiOutput && (
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs max-h-72 overflow-y-auto space-y-2">
                      <MarkdownMessage content={aiOutput} />
                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-1.5">
                        {aiMeta ? <span className="text-[10px] text-[var(--text-muted)]">{aiMeta}</span> : <span />}
                        <SpeakButton text={aiOutput} label="Listen" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="surface-card p-8 text-center text-sm text-[var(--text-muted)]">
              Create or select a notebook on the left to add study sources and run source-grounded Q&amp;A.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
