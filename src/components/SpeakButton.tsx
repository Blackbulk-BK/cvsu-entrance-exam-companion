"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Square, Volume2 } from "lucide-react";

export function SpeakButton({
  text,
  label,
}: {
  text: string;
  label?: string;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  };

  useEffect(() => stop, []);

  const handleToggle = async () => {
    if (status === "playing") {
      stop();
      return;
    }
    if (status === "loading") return;

    setStatus("loading");
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        urlRef.current = objectUrl;
        const audio = new Audio(objectUrl);
        audioRef.current = audio;
        audio.onended = () => stop();
        audio.onerror = () => stop();
        setStatus("playing");
        await audio.play();
        return;
      }
    } catch {
      // Fall back to SpeechSynthesis if offline
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const plain = text.replace(/[#*`>_~]/g, " ").replace(/\s+/g, " ").trim();
      const utt = new SpeechSynthesisUtterance(plain);
      utt.onend = () => setStatus("idle");
      utt.onerror = () => setStatus("idle");
      setStatus("playing");
      window.speechSynthesis.speak(utt);
    } else {
      setStatus("idle");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--brand-secondary)] hover:bg-[var(--bg-muted)]"
      aria-label={status === "playing" ? "Stop audio" : "Listen to response"}
      title={status === "playing" ? "Stop audio" : "Listen aloud"}
    >
      {status === "loading" ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : status === "playing" ? (
        <Square className="h-3.5 w-3.5 text-red-500" />
      ) : (
        <Volume2 className="h-3.5 w-3.5" />
      )}
      {label && <span>{status === "playing" ? "Stop" : label}</span>}
    </button>
  );
}
