"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";

export function AudioOverviewPlayer({
  topicTitle,
  categorySlug,
  fallbackScript,
}: {
  topicTitle: string;
  categorySlug?: string;
  fallbackScript: string;
}) {
  const [script, setScript] = useState<string>(fallbackScript);
  const [generating, setGenerating] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const generateAiAudioScript = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "audio_overview",
          categorySlug,
          prompt: `Create a spoken Audio Overview for: ${topicTitle}.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.text) {
        setScript(data.text);
        setShowTranscript(true);
      }
    } finally {
      setGenerating(false);
    }
  };

  const playSpeech = () => {
    if (!speechSupported) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      setSpeaking(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.rate = rate;
    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
    setPaused(false);
  };

  const pauseSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setSpeaking(false);
  };

  const stopSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[var(--brand-primary)]" />
          <span className="text-xs font-semibold text-[var(--brand-primary)]">
            Audio Overview — {topicTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={generating}
            onClick={generateAiAudioScript}
            className="btn-secondary px-2.5 py-1 text-[11px]"
          >
            {generating ? "Generating..." : "AI Refresh Script"}
          </button>

          {speechSupported ? (
            <>
              {!speaking ? (
                <button
                  type="button"
                  onClick={playSpeech}
                  className="btn-primary flex items-center gap-1 px-2.5 py-1 text-[11px]"
                >
                  <Play className="h-3 w-3" />
                  <span>{paused ? "Resume" : "Listen"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseSpeech}
                  className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-[11px]"
                >
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </button>
              )}
              {(speaking || paused) && (
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="btn-secondary flex items-center gap-1 px-2 py-1 text-[11px]"
                >
                  <Square className="h-3 w-3" />
                </button>
              )}
              <select
                aria-label="Audio playback speed"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-1 text-[11px]"
              >
                <option value={0.9}>0.9x</option>
                <option value={1}>1.0x</option>
                <option value={1.25}>1.25x</option>
              </select>
            </>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">Speech unsupported; read script below</span>
          )}

          <button
            type="button"
            onClick={() => setShowTranscript(!showTranscript)}
            className="text-[11px] font-medium text-[var(--brand-primary)] hover:underline px-1"
          >
            {showTranscript ? "Hide Script" : "Show Script"}
          </button>
        </div>
      </div>

      {showTranscript && (
        <p className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {script}
        </p>
      )}
    </div>
  );
}
