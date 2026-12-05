"use client";

import React, { useEffect, useRef, useState } from "react";
import { useAppEnvironment } from "@/components/PwaManager";
import { useSound } from "@/components/SoundProvider";
import {
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Paperclip,
  Send,
  Trash2,
  Video,
  WifiOff,
  X,
} from "lucide-react";

export interface DirectMessageItem {
  id: string;
  sender_id: string;
  sender_username: "Chen" | "Yoni";
  body: string;
  attachment_name: string | null;
  attachment_mime: string | null;
  attachment_size: number | null;
  attachment_url: string | null;
  created_at: string;
}

export function DirectChatClient({
  currentUsername,
  initialMessages,
}: {
  currentUsername: "Chen" | "Yoni";
  initialMessages: DirectMessageItem[];
}) {
  const { isOnline } = useAppEnvironment();
  const { play } = useSound();
  const [messages, setMessages] = useState<DirectMessageItem[]>(initialMessages);
  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const partnerName = currentUsername === "Chen" ? "Yoni" : "Chen";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Poll for new messages from partner every 4 seconds when online
  useEffect(() => {
    if (!isOnline) return;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch("/api/direct-chat");
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages as DirectMessageItem[]);
        }
      } catch {
        // Ignore transient polling error
      }
    }, 4000);
    return () => window.clearInterval(id);
  }, [isOnline]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !selectedFile) || sending || !isOnline) return;

    setSending(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("body", text.trim());
      if (selectedFile) {
        fd.append("file", selectedFile);
      }
      const res = await fetch("/api/direct-chat", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send message.");
        return;
      }
      play("click");
      setMessages((prev) => [...prev, data.message as DirectMessageItem]);
      setText("");
      setSelectedFile(null);
    } catch {
      setError("Network error sending message.");
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (id: string) => {
    const res = await fetch(`/api/direct-chat?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  return (
    <div className="space-y-4 animate-page-enter">
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-2 border-2 border-violet-300 bg-violet-50/50 dark:border-violet-800 dark:bg-violet-950/30">
        <div className="flex items-center gap-2.5">
          <MessageCircle className="h-6 w-6 text-violet-600 dark:text-violet-400" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Private Direct Chat • Chen &amp; Yoni Only
            </p>
            <h1 className="text-xl font-extrabold">Chat with {partnerName}</h1>
          </div>
        </div>
        <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold">
          Messages, Photos, Videos &amp; Files
        </span>
      </div>

      {!isOnline && (
        <div className="rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/50 p-3 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Direct Chat is offline. Connect to internet to send or receive messages.</span>
        </div>
      )}

      <div className="surface-card flex flex-col min-h-[480px] max-h-[70vh]">
        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-muted)] py-12">
              No messages yet. Say hi to {partnerName} or send a study photo, video, or file!
            </p>
          ) : (
            messages.map((m) => {
              const isMe = m.sender_username === currentUsername;
              const mime = m.attachment_mime ?? "";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[70%] rounded-2xl p-3 text-sm space-y-2 ${
                      isMe
                        ? "bg-blue-600 text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[10px] opacity-80 font-bold">
                      <span>{m.sender_username}</span>
                      <div className="flex items-center gap-1.5">
                        <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        {isMe && (
                          <button
                            type="button"
                            onClick={() => void deleteMessage(m.id)}
                            aria-label="Delete message"
                            className="hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}

                    {m.attachment_url && mime.startsWith("image/") && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.attachment_url}
                        alt={m.attachment_name ?? "Shared image"}
                        className="max-h-64 w-auto rounded-lg object-contain"
                      />
                    )}

                    {m.attachment_url && mime.startsWith("video/") && (
                      <video
                        src={m.attachment_url}
                        controls
                        className="max-h-64 w-full rounded-lg"
                      />
                    )}

                    {m.attachment_url && mime.startsWith("audio/") && (
                      <audio src={m.attachment_url} controls className="w-full" />
                    )}

                    {m.attachment_url &&
                      !mime.startsWith("image/") &&
                      !mime.startsWith("video/") &&
                      !mime.startsWith("audio/") && (
                        <a
                          href={m.attachment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold underline ${
                            isMe ? "bg-blue-700 text-white" : "bg-[var(--bg-surface)]"
                          }`}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>{m.attachment_name ?? "Download attachment"}</span>
                        </a>
                      )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <p className="px-4 py-1.5 text-xs font-semibold text-[var(--danger)]">{error}</p>
        )}

        {selectedFile && (
          <div className="mx-4 mb-2 flex items-center justify-between rounded-lg border border-blue-300 bg-blue-50 dark:bg-blue-950/40 px-3 py-1.5 text-xs">
            <span className="flex items-center gap-1.5 truncate font-semibold">
              {selectedFile.type.startsWith("video/") ? (
                <Video className="h-3.5 w-3.5 text-blue-600" />
              ) : selectedFile.type.startsWith("image/") ? (
                <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span className="truncate">{selectedFile.name}</span>
            </span>
            <button type="button" onClick={() => setSelectedFile(null)} aria-label="Remove file">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={sendMessage}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
        >
          <label
            className="btn-secondary flex cursor-pointer items-center justify-center p-2"
            title="Attach image, video, audio, or file"
          >
            <Paperclip className="h-4 w-4" />
            <input
              type="file"
              accept="image/*,video/*,audio/*,.pdf,.txt,.md"
              className="hidden"
              disabled={!isOnline}
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <input
            type="text"
            disabled={!isOnline}
            placeholder={isOnline ? `Message ${partnerName}...` : "Offline — Chat unavailable"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input-field text-sm"
          />

          <button
            type="submit"
            disabled={sending || !isOnline || (!text.trim() && !selectedFile)}
            className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sending ? "..." : "Send"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
