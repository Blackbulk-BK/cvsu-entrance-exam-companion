"use client";

import React, { useState } from "react";
import { HairoCatVector } from "@/components/VectorIllustrations";
import { SpeakButton } from "@/components/SpeakButton";
import {
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  Highlighter,
  Library,
  Sparkles,
  X,
} from "lucide-react";

interface GuideTab {
  id: string;
  label: string;
  highlightTarget: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}

const GUIDE_TABS: GuideTab[] = [
  {
    id: "plan",
    label: "1. 31-Day Plan",
    highlightTarget: "31-Day Plan & Calendar",
    icon: CalendarDays,
    title: "Choose Any Date & Study Until You Understand",
    body: "Open the 31-Day Plan or Study Calendar and tap any date from December 5 to January 4. Click 'Start Studying This Date' to read the lesson concepts, listen to the Generative Audio Overview, ask Hairo follow-up questions, and complete the 5-item understanding check before marking the day done.",
  },
  {
    id: "hairo",
    label: "2. Hairo AI & Quiz",
    highlightTarget: "Hairo AI Tutor (White & Black Cat)",
    icon: Bot,
    title: "Ask Hairo Anything & Take Interactive Chat Quizzes",
    body: "Meet Hairo, your white-and-black tuxedo cat AI tutor! Hairo knows your full 31-day schedule—ask 'What should I study on December 5?' anytime. Inside Hairo's chat, click 'Generate Quiz Tab in Chat' to choose letters, check boxes, and type words, and Hairo will grade and explain every answer. All chats save automatically!",
  },
  {
    id: "tools",
    label: "3. Notes & Audio",
    highlightTarget: "Floating Highlights, Audio & Mock Exam",
    icon: Highlighter,
    title: "Floating Highlights, Audio Overview & 5-Min Mock Simulator",
    body: "Use the floating Highlights pill anywhere to save important formulas with High/Medium/Low priority. On Learning Modules and Calendar lessons, tap 'Generate & Listen' for an Audio Overview or use the Speaker icon on any AI reply. When ready, run strict 5-minute timed Mock Examinations with a 1-minute sweep warning!",
  },
  {
    id: "refs",
    label: "4. References & App",
    highlightTarget: "Daily References & Offline App Mode",
    icon: Library,
    title: "Daily References, Offline App Mode & Credits",
    body: "Open Daily References in the menu to see where every day's topic comes from online (Khan Academy, IndiaBIX, 123test, Official CvSU). You can also install CvSU Reviewer as an app and study Modules, 31-Day Plan, and Quizzes offline (AI Chat and Cloud Sync stay locked offline).\n\nImportant Note: Blackbulk generated and built this website. All topics and strategies were deeply researched by Henrich and applied into this interactive reviewer—please remember that not everything is guaranteed to be exact official exam content, as it is based on examinee accounts and Henrich's deep research.",
  },
];

export function OnboardingTour({
  initialOpen,
  externalOpen,
  onCloseExternal,
}: {
  initialOpen: boolean;
  externalOpen?: boolean;
  onCloseExternal?: () => void;
}) {
  const [dismissed, setDismissed] = useState(!initialOpen);
  const [stage, setStage] = useState<"prompt" | "tour">("prompt");
  const [tabIdx, setTabIdx] = useState(0);

  const visible = !dismissed || Boolean(externalOpen);
  if (!visible) return null;

  const markSeenAndClose = async () => {
    setDismissed(true);
    setStage("prompt");
    setTabIdx(0);
    onCloseExternal?.();
    try {
      await fetch("/api/onboarding", { method: "POST" });
    } catch {
      // Non-blocking
    }
  };

  const activeTab = GUIDE_TABS[tabIdx];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="surface-card w-full max-w-xl p-6 space-y-5 animate-page-enter">
        {stage === "prompt" ? (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <HairoCatVector className="h-20 w-20" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Hairo Welcomes You to CvSU Reviewer
              </p>
              <h2 className="text-xl font-extrabold">Want to know how this website works?</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Hairo can walk you through the tabs, highlights, interactive chat quizzes, and audio tools in 30 seconds.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void markSeenAndClose()}
                className="btn-secondary px-5 py-2.5 text-sm"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => setStage("tour")}
                className="btn-primary flex items-center gap-1.5 px-5 py-2.5 text-sm bg-blue-600 hover:bg-blue-700"
              >
                <Sparkles className="h-4 w-4" />
                <span>Yes, Continue</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <HairoCatVector className="h-11 w-11 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Hairo&apos;s Guided Tour • Highlighting: {activeTab.highlightTarget}
                  </p>
                  <h2 className="text-base font-extrabold">{activeTab.title}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void markSeenAndClose()}
                aria-label="Close guide"
              >
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>

            {/* Interactive Highlighted Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {GUIDE_TABS.map((t, i) => {
                const Icon = t.icon;
                const active = i === tabIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTabIdx(i)}
                    className={`flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold shrink-0 transition-all ${
                      active
                        ? "border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 ring-2 ring-amber-300/60"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Audio Overlay + Tab Content */}
            <div className="rounded-xl border-2 border-blue-300 bg-blue-50/40 dark:border-blue-800 dark:bg-blue-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-blue-700 dark:text-blue-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  Audio Overlay Available
                </span>
                <SpeakButton
                  key={activeTab.id}
                  text={`${activeTab.title}. ${activeTab.body}`}
                  label="Listen to Hairo"
                />
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
                {activeTab.body}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={tabIdx === 0}
                onClick={() => setTabIdx((i) => Math.max(0, i - 1))}
                className="btn-secondary px-3.5 py-1.5 text-xs"
              >
                Previous
              </button>

              {tabIdx < GUIDE_TABS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setTabIdx((i) => i + 1)}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  Next Highlight →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void markSeenAndClose()}
                  className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Continue to CvSU Reviewer</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
