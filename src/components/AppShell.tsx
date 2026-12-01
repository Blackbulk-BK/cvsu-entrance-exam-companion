"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Bot,
  NotebookPen,
  Layers,
  ClipboardCheck,
  Timer,
  FileText,
  BookmarkCheck,
  BarChart3,
  Users,
  Trophy,
  Library,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  Info,
  ListChecks,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { FloatingStudyDock } from "./FloatingStudyDock";

interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Core",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/study-plan", label: "My Study Plan", icon: ListChecks },
      { href: "/calendar", label: "Study Calendar", icon: CalendarDays },
      { href: "/modules", label: "Learning Modules", icon: BookOpen },
    ],
  },
  {
    label: "AI & Study Tools",
    items: [
      { href: "/coach", label: "AI Study Coach", icon: Bot },
      { href: "/notebook", label: "AI Notebook", icon: NotebookPen },
      { href: "/flashcards", label: "Flashcards", icon: Layers },
      { href: "/notes", label: "My Notes & OCR", icon: FileText },
      { href: "/saved-learnings", label: "Saved Learnings", icon: BookmarkCheck },
      { href: "/timer", label: "Study Timer", icon: Timer },
    ],
  },
  {
    label: "Practice & Exams",
    items: [
      { href: "/quizzes", label: "Quizzes & Practice", icon: ClipboardCheck },
      { href: "/mock-exam", label: "Mock Examinations", icon: Timer },
      { href: "/reports", label: "Performance Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Space & Resources",
    items: [
      { href: "/shared", label: "Shared Study Space", icon: Users },
      { href: "/achievements", label: "Achievements & Goals", icon: Trophy },
      { href: "/resources", label: "Resource Library", icon: Library },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/about", label: "About", icon: Info },
    ],
  },
];

export function AppShell({
  username,
  children,
}: {
  username?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <Link href="/dashboard" className="block">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
              CvSU Indang
            </p>
            <h1 className="text-base font-bold text-[var(--text-primary)]">
              Exam Companion
            </h1>
          </Link>
          {username && (
            <span className="rounded bg-[var(--bg-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-primary)]">
              {username}
            </span>
          )}
        </div>

        <nav aria-label="Primary navigation" className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[var(--bg-tint)] text-[var(--brand-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary flex flex-1 items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs"
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-[var(--danger)]"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
        <p className="text-center text-[11px] text-[var(--text-muted)]">
          Planned by Henrich G. Angeles
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
          <Link href="/dashboard" className="text-sm font-bold text-[var(--brand-primary)]">
            CvSU Exam Companion
          </Link>
          <div className="flex items-center gap-2">
            {username && (
              <span className="rounded bg-[var(--bg-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-primary)]">
                {username}
              </span>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="btn-secondary p-1.5"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="no-print fixed inset-0 z-40 flex lg:hidden">
            <div className="w-72 max-w-[85vw] overflow-y-auto bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] shadow-lg">
              {sidebarContent}
            </div>
            <div
              className="flex-1 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">
          {children}
        </main>
        <FloatingStudyDock />
      </div>
    </div>
  );
}
