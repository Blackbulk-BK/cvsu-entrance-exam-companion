"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Lock, UserPlus } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (mode === "signin") {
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
        } else if (data.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      } else {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: identifier, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Account creation failed.");
          return;
        }
        setSuccessMsg(data.message);
        setIdentifier("");
        setPassword("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="surface-card w-full max-w-md p-8 animate-page-enter">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
            CvSU Indang Preparation
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            CvSU Reviewer
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Sign in with your name and password, or request a new account for approval by Blackbulk.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-muted)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-colors ${
              mode === "signin"
                ? "bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-sm"
                : "text-[var(--text-muted)]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-colors ${
              mode === "register"
                ? "bg-[var(--bg-surface)] text-[var(--brand-secondary)] shadow-sm"
                : "text-[var(--text-muted)]"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="identifier" className="mb-1.5 block text-sm font-semibold">
              {mode === "signin" ? "Name" : "Your Name"}
            </label>
            <input
              id="identifier"
              type="text"
              required
              autoComplete="username"
              placeholder={mode === "signin" ? "e.g., Chen, Yoni, or Blackbulk" : "Enter your name"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "register" ? 6 : 1}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder={mode === "register" ? "At least 6 characters" : "Enter password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="rounded-lg border border-[var(--success)] bg-[var(--success-bg)] px-3 py-2 text-xs font-semibold text-[var(--success)]"
            >
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm ${
              mode === "register" ? "bg-blue-600 hover:bg-blue-700" : ""
            }`}
          >
            {mode === "signin" ? <Lock className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            <span>
              {loading
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign In"
                  : "Request Account"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
          <span>New accounts require Blackbulk approval.</span>
          <Link href="/about" className="font-semibold text-[var(--brand-primary)] hover:underline">
            About
          </Link>
        </div>
      </div>
    </div>
  );
}
