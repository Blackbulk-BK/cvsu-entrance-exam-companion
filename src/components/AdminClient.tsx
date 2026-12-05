"use client";

import React, { useState } from "react";
import { CheckCircle2, ShieldAlert, UserCheck, Users, XCircle } from "lucide-react";

export interface PendingRequestItem {
  id: string;
  requested_name: string;
  status: string;
  created_at: string;
}

export interface UserStatItem {
  id: string;
  username: string;
  role: string;
  studyMinutes: number;
  sessionCount: number;
  questionsAnswered: number;
  accuracyPct: number | null;
  completedDays: number;
  masteredTopics: number;
  hasSeenOnboarding: boolean;
}

export function AdminClient({
  initialPending,
  userStats,
}: {
  initialPending: PendingRequestItem[];
  userStats: UserStatItem[];
}) {
  const [pending, setPending] = useState<PendingRequestItem[]>(initialPending);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const decide = async (requestId: string, decision: "approve" | "reject") => {
    setBusyId(requestId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Action failed.");
        return;
      }
      setPending((prev) => prev.filter((p) => p.id !== requestId));
      setNotice(
        decision === "approve"
          ? "Account approved! They can now sign in with their name and password."
          : "Account request rejected and removed."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="surface-card p-5 border-2 border-blue-400 bg-blue-50/70 dark:border-blue-700 dark:bg-blue-950/40">
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
          <ShieldAlert className="h-5 w-5" />
          <p className="text-xs font-extrabold uppercase tracking-wider">Blackbulk Admin Portal</p>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold">User Statistics &amp; Account Approvals</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage pending sign-up requests and monitor study progress across all approved learners.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Pending Account Approvals */}
      <section className="surface-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-extrabold">
            Pending Account Requests ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No pending account requests right now. New requests from Create Account appear here.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pending.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/30 p-3.5"
              >
                <div>
                  <p className="text-sm font-extrabold">{req.requested_name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Requested: {req.created_at.slice(0, 10)} • Status: Pending Approval
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void decide(req.id, "approve")}
                    className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void decide(req.id, "reject")}
                    className="btn-secondary flex items-center gap-1 px-3 py-1.5 text-xs text-[var(--danger)]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Users Statistics */}
      <section className="surface-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-extrabold">Users Study Statistics ({userStats.length})</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Study Time</th>
                <th className="py-2 pr-4">Sessions</th>
                <th className="py-2 pr-4">Questions</th>
                <th className="py-2 pr-4">Accuracy</th>
                <th className="py-2 pr-4">Days Done</th>
                <th className="py-2">Topics Mastered</th>
              </tr>
            </thead>
            <tbody>
              {userStats.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border-subtle)]">
                  <td className="py-2.5 pr-4 font-bold">{u.username}</td>
                  <td className="py-2.5 pr-4 capitalize">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.studyMinutes} min</td>
                  <td className="py-2.5 pr-4">{u.sessionCount}</td>
                  <td className="py-2.5 pr-4">{u.questionsAnswered}</td>
                  <td className="py-2.5 pr-4">
                    {u.accuracyPct !== null ? `${u.accuracyPct}%` : "—"}
                  </td>
                  <td className="py-2.5 pr-4">{u.completedDays} / 31</td>
                  <td className="py-2.5">{u.masteredTopics} / 17</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
