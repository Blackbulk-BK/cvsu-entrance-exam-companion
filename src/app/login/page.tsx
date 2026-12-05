"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight } from "lucide-react";
import { CoachMascotVector } from "@/components/VectorIllustrations";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      if (data.mustChangePassword) {
        router.push("/change-password");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="surface-card w-full max-w-md p-8">
        <div className="mb-6">
          <div className="mb-3 flex items-center gap-3">
            <CoachMascotVector className="h-14 w-14 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
                Private Learning Platform
              </p>
              <h1 className="mt-0.5 text-xl font-extrabold text-[var(--text-primary)]">
                CvSU Exam Companion
              </h1>
            </div>
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in using just your username (<strong>Chen</strong> or <strong>Yoni</strong>) and password—no email address needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium">
              Username
            </label>
            <input
              id="identifier"
              type="text"
              required
              autoComplete="username"
              placeholder="Chen or Yoni"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[var(--danger)] bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? "Signing in..." : "Sign in"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] flex items-center justify-between">
          <span>Public registration is disabled.</span>
          <Link href="/about" className="text-[var(--brand-primary)] hover:underline">
            About this platform
          </Link>
        </div>
      </div>
    </div>
  );
}
