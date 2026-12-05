"use client";

import React, { useState } from "react";
import { CheckSquare, Send, Square } from "lucide-react";
import { useSound } from "@/components/SoundProvider";

export interface ChatQuizQuestion {
  id: string;
  type: "choice" | "checkboxes" | "word";
  prompt: string;
  options?: string[];
  placeholder?: string;
}

export interface ChatQuizSpec {
  title: string;
  questions: ChatQuizQuestion[];
}

export function extractQuizFromMessage(text: string): {
  cleanMarkdown: string;
  quiz: ChatQuizSpec | null;
} {
  const match = text.match(/```cvsu-quiz\s*([\s\S]*?)```/);
  if (!match) return { cleanMarkdown: text, quiz: null };

  try {
    const parsed = JSON.parse(match[1]) as ChatQuizSpec;
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return { cleanMarkdown: text, quiz: null };
    }
    const cleanMarkdown = text.replace(match[0], "").trim();
    return { cleanMarkdown, quiz: parsed };
  } catch {
    return { cleanMarkdown: text, quiz: null };
  }
}

export function InteractiveChatQuiz({
  quiz,
  disabled,
  onSubmitToHairo,
}: {
  quiz: ChatQuizSpec;
  disabled?: boolean;
  onSubmitToHairo: (summaryPrompt: string) => void;
}) {
  const { play } = useSound();
  const [choiceAns, setChoiceAns] = useState<Record<string, string>>({});
  const [boxAns, setBoxAns] = useState<Record<string, string[]>>({});
  const [wordAns, setWordAns] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const toggleBox = (qId: string, opt: string) => {
    play("click");
    setBoxAns((prev) => {
      const current = prev[qId] ?? [];
      const next = current.includes(opt)
        ? current.filter((x) => x !== opt)
        : [...current, opt];
      return { ...prev, [qId]: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || submitted) return;
    setSubmitted(true);
    play("levelup");

    const lines = quiz.questions.map((q, idx) => {
      if (q.type === "choice") {
        return `${idx + 1}. "${q.prompt}" -> Selected letter/option: ${choiceAns[q.id] ?? "(blank)"}`;
      }
      if (q.type === "checkboxes") {
        const picked = (boxAns[q.id] ?? []).join(", ") || "(none checked)";
        return `${idx + 1}. "${q.prompt}" -> Checked boxes: [${picked}]`;
      }
      return `${idx + 1}. "${q.prompt}" -> Typed/applied word: "${wordAns[q.id] ?? "(blank)"}"`;
    });

    onSubmitToHairo(
      `Here are my answers for the interactive quiz "${quiz.title}". Please grade each item, explain any mistakes clearly, and tell me what to practice next:\n\n${lines.join("\n")}`
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-xl border-2 border-blue-300 bg-blue-50/50 dark:border-blue-700 dark:bg-blue-950/30 p-3.5 space-y-3"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          Interactive Quiz Tab — {quiz.title}
        </p>
        {submitted && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            Sent to Hairo
          </span>
        )}
      </div>

      <div className="space-y-3">
        {quiz.questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs space-y-2"
          >
            <p className="font-bold text-[var(--text-primary)]">
              {idx + 1}. {q.prompt}
            </p>

            {q.type === "choice" && q.options && (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {q.options.map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  const selected = choiceAns[q.id] === `${letter}: ${opt}`;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() => {
                        play("click");
                        setChoiceAns((prev) => ({ ...prev, [q.id]: `${letter}: ${opt}` }));
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                        selected
                          ? "border-blue-500 bg-blue-50 font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                          : "border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                        {letter}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === "checkboxes" && q.options && (
              <div className="space-y-1.5">
                {q.options.map((opt) => {
                  const checked = (boxAns[q.id] ?? []).includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() => toggleBox(q.id, opt)}
                      className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                        checked
                          ? "border-violet-500 bg-violet-50 font-semibold dark:bg-violet-950/40"
                          : "border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-violet-600 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === "word" && (
              <input
                type="text"
                disabled={submitted}
                placeholder={q.placeholder || "Type your answer word or value..."}
                value={wordAns[q.id] ?? ""}
                onChange={(e) => setWordAns((prev) => ({ ...prev, [q.id]: e.target.value }))}
                className="input-field text-xs"
              />
            )}
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={disabled || submitted}
        className="btn-primary flex w-full items-center justify-center gap-1.5 py-2 text-xs bg-blue-600 hover:bg-blue-700"
      >
        <Send className="h-3.5 w-3.5" />
        <span>{submitted ? "Analyzed by Hairo" : "Submit Quiz to Hairo for Analysis"}</span>
      </button>
    </form>
  );
}
