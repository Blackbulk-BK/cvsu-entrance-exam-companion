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
  Volume2,
  VolumeX,
  Download,
  Compass,
  ShieldAlert,
  HelpCircle,
  MessageCircle,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useSound } from "./SoundProvider";
import { useAppEnvironment } from "./PwaManager";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { FloatingStudyDock } from "./FloatingStudyDock";
import { OnboardingTour } from "./OnboardingTour";

interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const STUDENT_NAV_GROUPS: NavGroup[] = [
  {
    label: "Core",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/study-plan", label: "31-Day Plan", icon: ListChecks },
      { href: "/calendar", label: "Study Calendar", icon: CalendarDays },
      { href: "/modules", label: "Learning Modules", icon: BookOpen },
      { href: "/references", label: "Daily References", icon: Compass },
    ],
  },
  {
    label: "Hairo AI & Tools",
    items: [
      { href: "/coach", label: "Hairo AI & Slides", icon: Bot },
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
    label: "Space & Goals",
    items: [
      { href: "/achievements", label: "Goals & Badges", icon: Trophy },
      { href: "/shared", label: "Shared Study Space", icon: Users },
      { href: "/resources", label: "Resource Library", icon: Library },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/about", label: "About", icon: Info },
    ],
  },
];

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: "Administration",
    items: [{ href: "/admin", label: "Admin Portal & Stats", icon: ShieldAlert }],
  },
];

const MOBILE_BOTTOM_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/study-plan", label: "Plan", icon: ListChecks },
  { href: "/calendar", label: "Study", icon: CalendarDays },
  { href: "/quizzes", label: "Quiz", icon: ClipboardCheck },
  { href: "/coach", label: "Hairo", icon: Bot },
];

export function AppShell({
  username,
  role = "student",
  hasSeenOnboarding = true,
  children,
}: {
  username?: string;
  role?: "student" | "admin";
  hasSeenOnboarding?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { muted, toggleMute, play } = useSound();
  const { triggerInstall } = useAppEnvironment();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const canUseDirectChat = username === "Chen" || username === "Yoni";
  const navGroups =
    role === "admin"
      ? ADMIN_NAV_GROUPS
      : STUDENT_NAV_GROUPS.map((g) =>
          g.label === "Space & Goals" && canUseDirectChat
            ? {
                ...g,
                items: [
                  { href: "/chat", label: "Direct Chat (Chen & Yoni)", icon: MessageCircle },
                  ...g.items,
                ],
              }
            : g
        );

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  const toggleTheme = () => {
    play("click");
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <Link
            href={role === "admin" ? "/admin" : "/dashboard"}
            className="block"
            onClick={() => setMobileOpen(false)}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
              CvSU Indang
            </p>
            <h1 className="text-base font-extrabold text-[var(--text-primary)]">
              CvSU Reviewer
            </h1>
          </Link>
          {username && (
            <span className="rounded-full bg-[var(--bg-tint)] border border-[var(--brand-primary)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
              {username}
            </span>
          )}
        </div>

        <nav aria-label="Primary navigation" className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                        prefetch={true}
                        onClick={() => {
                          play("click");
                          setMobileOpen(false);
                        }}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[var(--bg-tint)] text-[var(--brand-primary)] border border-[var(--brand-primary)]/30"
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
        {role !== "admin" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                void triggerInstall();
              }}
              className="btn-secondary flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install App</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setGuideOpen(true);
              }}
              className="btn-secondary flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-blue-700 dark:text-blue-300"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Site Guide</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs"
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5 text-blue-500" />}
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="btn-secondary flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs"
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" /> : <Volume2 className="h-3.5 w-3.5 text-[var(--brand-primary)]" />}
            <span>{muted ? "Muted" : "Sound"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary flex w-full items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-[var(--danger)]"
          aria-label="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
        <p className="text-center text-[11px] text-[var(--text-muted)]">
          Generated by Blackbulk • Deeply researched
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

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 lg:hidden">
          <Link
            href={role === "admin" ? "/admin" : "/dashboard"}
            className="text-sm font-extrabold text-[var(--brand-primary)]"
          >
            CvSU Reviewer
          </Link>
          <div className="flex items-center gap-2">
            {role !== "admin" && (
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="btn-secondary p-1.5"
                aria-label="Install app"
                title="Install App"
              >
                <Download className="h-4 w-4 text-emerald-600" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleMute}
              className="btn-secondary p-1.5"
              aria-label={muted ? "Unmute sound" : "Mute sound"}
            >
              {muted ? <VolumeX className="h-4 w-4 text-[var(--text-muted)]" /> : <Volume2 className="h-4 w-4 text-[var(--brand-primary)]" />}
            </button>
            {username && (
              <span className="rounded-full bg-[var(--bg-tint)] border border-[var(--brand-primary)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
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
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div className="w-72 max-w-[85vw] overflow-y-auto bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] shadow-xl">
              {sidebarContent}
            </div>
            <div
              className="flex-1 bg-black/45"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 pb-36 sm:px-6 lg:px-8 lg:pb-24 animate-page-enter">
          {children}
        </main>

        {role !== "admin" && (
          <>
            <FloatingStudyDock />
            <OnboardingTour
              initialOpen={!hasSeenOnboarding}
              externalOpen={guideOpen}
              onCloseExternal={() => setGuideOpen(false)}
            />

            {/* Mobile Bottom Quick-Access Bar */}
            <nav
              aria-label="Mobile quick navigation"
              className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-1.5 lg:hidden"
            >
              {MOBILE_BOTTOM_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    prefetch={true}
                    onClick={() => play("click")}
                    className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-semibold ${
                      active ? "text-[var(--brand-primary)] bg-[var(--bg-tint)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
