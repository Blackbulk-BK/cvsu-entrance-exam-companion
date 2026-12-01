"use client";

import React, { useState } from "react";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { ProviderHealthSnapshot } from "@/lib/ai/providers";
import { useTheme, type ThemeMode } from "@/components/ThemeProvider";
import { ShieldCheck } from "lucide-react";

export function SettingsClient({
  userId,
  username,
  initialTargetProgram,
  initialShareProgress,
  initialShareStreak,
  initialShareHours,
  initialCycleStart,
  initialCycleEnd,
  aiProviders,
}: {
  userId: string;
  username: string;
  initialTargetProgram: string;
  initialShareProgress: boolean;
  initialShareStreak: boolean;
  initialShareHours: boolean;
  initialCycleStart: string;
  initialCycleEnd: string;
  aiProviders: ProviderHealthSnapshot[];
}) {
  const { theme, setTheme } = useTheme();
  const [targetProgram, setTargetProgram] = useState(initialTargetProgram);
  const [shareProgress, setShareProgress] = useState(initialShareProgress);
  const [shareStreak, setShareStreak] = useState(initialShareStreak);
  const [shareHours, setShareHours] = useState(initialShareHours);
  const [cycleStart, setCycleStart] = useState(initialCycleStart);
  const [cycleEnd, setCycleEnd] = useState(initialCycleEnd);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const supabase = createBrowserSupabaseClient();
    const [{ error: pErr }, { error: prefErr }] = await Promise.all([
      supabase
        .from("profiles")
        .update({
          target_program: targetProgram.trim(),
          share_progress_with_partner: shareProgress,
          share_streak_with_partner: shareStreak,
          share_hours_with_partner: shareHours,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId),
      supabase
        .from("user_preferences")
        .upsert(
          {
            user_id: userId,
            theme,
            cycle_start_date: cycleStart,
            cycle_end_date: cycleEnd,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        ),
    ]);

    setSavedMsg(
      !pErr && !prefErr ? "Preferences and privacy settings saved." : "Failed to save settings."
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Account, Privacy &amp; AI Status
        </p>
        <h1 className="text-2xl font-bold">Settings ({username})</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveSettings} className="surface-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Study &amp; Partner Privacy Settings</h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Target CvSU Program (optional)
            </label>
            <input
              type="text"
              placeholder="e.g., BS Computer Science / BS Nursing / BS Civil Engineering"
              value={targetProgram}
              onChange={(e) => setTargetProgram(e.target.value)}
              className="input-field text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Cycle Start (Manila)
              </label>
              <input
                type="date"
                value={cycleStart}
                onChange={(e) => setCycleStart(e.target.value)}
                className="input-field text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Cycle End (Manila)
              </label>
              <input
                type="date"
                value={cycleEnd}
                onChange={(e) => setCycleEnd(e.target.value)}
                className="input-field text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Appearance Theme
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
              className="input-field text-sm"
            >
              <option value="system">System Default</option>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Optional Partner Visibility (Private by Default)
            </p>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={shareProgress} onChange={(e) => setShareProgress(e.target.checked)} />
              <span>Allow partner to see overall topic completion</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={shareStreak} onChange={(e) => setShareStreak(e.target.checked)} />
              <span>Allow partner to see current study streak</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={shareHours} onChange={(e) => setShareHours(e.target.checked)} />
              <span>Allow partner to see total tracked study hours</span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Link href="/change-password" className="text-xs font-medium text-[var(--brand-primary)] hover:underline">
              Change Password
            </Link>
            <button type="submit" className="btn-primary px-4 py-2 text-xs">
              Save Settings
            </button>
          </div>

          {savedMsg && <p className="text-xs text-[var(--success)]">{savedMsg}</p>}
        </form>

        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" />
            <h2 className="text-base font-semibold">AI Provider Status &amp; Failover</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            All Groq and Gemini credentials remain strictly server-side. Complete API keys are never exposed to the browser.
          </p>

          <div className="space-y-2.5">
            {aiProviders.map((p) => (
              <div key={p.provider} className="rounded border border-[var(--border-subtle)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="uppercase">{p.provider}</span>
                  <span className={p.available ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                    {!p.configured ? "Not configured" : p.available ? "Available" : "Circuit Open / Cooling Down"}
                  </span>
                </div>
                <p className="text-[var(--text-muted)]">
                  Configured credential slots: {p.keyCount} • Consecutive errors: {p.consecutiveFailures}
                </p>
                {p.lastErrorCode && (
                  <p className="text-[var(--danger)]">Last error code: {p.lastErrorCode}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
