"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, Sparkles, Square, Volume2 } from "lucide-react";
import { MarkdownMessage } from "@/components/MarkdownMessage";

export function AudioOverviewPlayer({
  topicTitle,
  categorySlug,
  lessonContext,
  fallbackScript,
}: {
  topicTitle: string;
  categorySlug?: string;
  lessonContext?: string;
  fallbackScript: string;
}) {
  const [script, setScript] = useState<string>(fallbackScript);
  const [status, setStatus] = useState<"idle" | "generating_script" | "synthesizing" | "playing" | "paused">("idle");
  const [providerLabel, setProviderLabel] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const cleanupAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  };

  useEffect(() => cleanupAudio, []);

  const speakText = async (textToSpeak: string) => {
    setStatus("synthesizing");
    try {
      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak }),
      });

      if (ttsRes.ok) {
        const provider = ttsRes.headers.get("X-TTS-Provider");
        setProviderLabel(provider === "fish-audio" ? "Fish Audio" : "Neural Voice");
        const blob = await ttsRes.blob();
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => cleanupAudio();
        audio.onerror = () => cleanupAudio();
        setStatus("playing");
        await audio.play();
        return;
      }
    } catch {
      // Fallback to browser SpeechSynthesis
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const plain = textToSpeak.replace(/[#*`>_~]/g, " ").replace(/\s+/g, " ").trim();
      const utt = new SpeechSynthesisUtterance(plain);
      utt.onend = () => setStatus("idle");
      utt.onerror = () => setStatus("idle");
      setProviderLabel("Browser Speech");
      setStatus("playing");
      window.speechSynthesis.speak(utt);
    } else {
      setStatus("idle");
    }
  };

  const generateAndPlayOverview = async () => {
    cleanupAudio();
    setStatus("generating_script");
    let nextScript = script;
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "audio_overview",
          categorySlug,
          prompt: `Create a clear, spoken Generative Audio Overview that reads and explains the lesson "${topicTitle}" aloud.\n\nLesson Details:\n${lessonContext || fallbackScript}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.text) {
        nextScript = data.text;
        setScript(nextScript);
        setShowTranscript(true);
      }
    } catch {
      // Use fallbackScript if AI unavailable
    }
    await speakText(nextScript);
  };

  const handlePlayPause = async () => {
    if (status === "playing") {
      if (audioRef.current) {
        audioRef.current.pause();
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      if (audioRef.current) {
        await audioRef.current.play();
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
      }
      setStatus("playing");
      return;
    }

    await speakText(script);
  };

  const busy = status === "generating_script" || status === "synthesizing";

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
              Generative Audio Overview — {topicTitle}
            </p>
            {providerLabel && (
              <p className="text-[10px] text-[var(--text-muted)]">Voice: {providerLabel}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void generateAndPlayOverview()}
            className="btn-primary flex items-center gap-1 px-2.5 py-1 text-[11px] bg-blue-600 hover:bg-blue-700"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            <span>
              {status === "generating_script"
                ? "Writing Lesson..."
                : status === "synthesizing"
                  ? "Voicing..."
                  : "Generate & Listen"}
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePlayPause()}
            className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-[11px]"
          >
            {status === "playing" ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{status === "playing" ? "Pause" : status === "paused" ? "Resume" : "Read Lesson"}</span>
          </button>

          {(status === "playing" || status === "paused") && (
            <button
              type="button"
              onClick={cleanupAudio}
              className="btn-secondary flex items-center gap-1 px-2 py-1 text-[11px]"
              aria-label="Stop audio"
            >
              <Square className="h-3 w-3 text-red-500" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTranscript(!showTranscript)}
            className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline px-1"
          >
            {showTranscript ? "Hide Script" : "Show Script"}
          </button>
        </div>
      </div>

      {showTranscript && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)]">
          <MarkdownMessage content={script} />
        </div>
      )}
    </div>
  );
}
