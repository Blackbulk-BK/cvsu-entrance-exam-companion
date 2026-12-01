"use client";

import React, { useState } from "react";
import { Send, Trash2, Users } from "lucide-react";

export interface SharedItem {
  id: string;
  owner_id: string;
  shared_with_user_id: string;
  resource_type: string;
  resource_id: string | null;
  title: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export function SharedSpaceClient({
  userId,
  username,
  partnerName,
  myNotes,
  myDecks,
  initialShared,
}: {
  userId: string;
  username: string;
  partnerName: string | null;
  myNotes: Array<{ id: string; title: string }>;
  myDecks: Array<{ id: string; title: string }>;
  initialShared: SharedItem[];
}) {
  const [sharedItems, setSharedItems] = useState<SharedItem[]>(initialShared);
  const [shareType, setShareType] = useState<"encouragement" | "study_invite" | "note" | "flashcard_deck" | "goal">("encouragement");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedResourceId, setSelectedResourceId] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const submitShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    let finalTitle = title.trim();
    if (shareType === "note") {
      finalTitle = myNotes.find((n) => n.id === selectedResourceId)?.title ?? finalTitle;
    } else if (shareType === "flashcard_deck") {
      finalTitle = myDecks.find((d) => d.id === selectedResourceId)?.title ?? finalTitle;
    }
    if (!finalTitle) return;

    const res = await fetch("/api/shared", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceType: shareType,
        resourceId:
          shareType === "note" || shareType === "flashcard_deck" ? selectedResourceId || null : null,
        title: finalTitle,
        payload: { message: message.trim(), from: username },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Unable to share.");
      return;
    }
    setSharedItems((prev) => [data.shared as SharedItem, ...prev]);
    setTitle("");
    setMessage("");
    setStatusMsg("Shared with partner.");
  };

  const revokeShare = async (id: string) => {
    const res = await fetch(`/api/shared?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setSharedItems((prev) => prev.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Explicit Partner Collaboration
        </p>
        <h1 className="text-2xl font-bold">Shared Study Space</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Private records stay private by default. Only items you explicitly share here are visible to{" "}
          <strong>{partnerName ?? "your study partner"}</strong>.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submitShare} className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[var(--brand-primary)]" />
            <span>Share With {partnerName ?? "Partner"}</span>
          </h2>

          <select
            value={shareType}
            onChange={(e) => setShareType(e.target.value as typeof shareType)}
            className="input-field text-xs"
          >
            <option value="encouragement">Encouragement Message</option>
            <option value="study_invite">Study Session Invitation</option>
            <option value="goal">Shared Goal</option>
            <option value="note">Share One of My Notes</option>
            <option value="flashcard_deck">Share a Flashcard Deck</option>
          </select>

          {shareType === "note" && (
            <select
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              className="input-field text-xs"
            >
              <option value="">Select a note...</option>
              {myNotes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          )}

          {shareType === "flashcard_deck" && (
            <select
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              className="input-field text-xs"
            >
              <option value="">Select a flashcard deck...</option>
              {myDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          )}

          {(shareType === "encouragement" || shareType === "study_invite" || shareType === "goal") && (
            <input
              type="text"
              required
              placeholder="Title (e.g., 8 PM 5-min Clerical Sprint together)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field text-xs"
            />
          )}

          <textarea
            rows={3}
            placeholder="Optional message or note..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="input-field text-xs"
          />

          <button type="submit" className="btn-primary flex w-full items-center justify-center gap-1.5 py-2 text-xs">
            <Send className="h-3.5 w-3.5" />
            <span>Share Explicitly</span>
          </button>

          {statusMsg && <p className="text-xs text-[var(--brand-primary)]">{statusMsg}</p>}
        </form>

        <div className="surface-card p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold">Shared Feed</h2>
          {sharedItems.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Nothing shared yet. Share an encouragement message, study invite, note, or deck to collaborate.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {sharedItems.map((item) => {
                const isOwner = item.owner_id === userId;
                const msg = typeof item.payload?.message === "string" ? item.payload.message : "";
                return (
                  <li key={item.id} className="rounded border border-[var(--border-subtle)] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--brand-primary)]">
                        [{item.resource_type.replace("_", " ")}] {item.title}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[var(--text-muted)]">
                          {isOwner ? "Shared by you" : `From ${partnerName ?? "partner"}`}
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => revokeShare(item.id)}
                            className="text-[var(--text-muted)] hover:text-[var(--danger)]"
                            aria-label="Revoke share"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {msg && <p className="text-[var(--text-secondary)]">{msg}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
