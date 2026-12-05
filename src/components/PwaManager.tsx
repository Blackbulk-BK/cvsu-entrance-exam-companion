"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { WifiOff, Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

interface AppInstallContextValue {
  isOnline: boolean;
  canPromptInstall: boolean;
  triggerInstall: () => Promise<void>;
  openInstallGuide: () => void;
}

const AppInstallContext = createContext<AppInstallContextValue>({
  isOnline: true,
  canPromptInstall: false,
  triggerInstall: async () => {},
  openInstallGuide: () => {},
});

export function useAppEnvironment() {
  return useContext(AppInstallContext);
}

export function PwaManager({ children }: { children?: React.ReactNode }) {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const triggerInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const res = await installPrompt.userChoice;
      if (res.outcome === "accepted") {
        setInstallPrompt(null);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <AppInstallContext.Provider
      value={{
        isOnline,
        canPromptInstall: Boolean(installPrompt),
        triggerInstall,
        openInstallGuide: () => setShowGuideModal(true),
      }}
    >
      {children}

      {!isOnline && (
        <div
          role="status"
          className="no-print fixed top-14 inset-x-3 sm:inset-x-auto sm:right-4 z-50 flex items-center gap-2 rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 shadow-lg"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            Offline Study Mode: Modules, Quizzes &amp; Timer work offline; Hairo AI &amp; Cloud Sync require internet.
          </span>
        </div>
      )}

      {installPrompt && !dismissed && (
        <div className="no-print fixed bottom-20 left-3 z-40 lg:bottom-4 flex items-center gap-3 rounded-xl border-2 border-emerald-400 bg-[var(--bg-surface)] px-4 py-2.5 text-xs shadow-lg">
          <Download className="h-4 w-4 text-emerald-600" />
          <span className="font-semibold">Install CvSU Reviewer App</span>
          <button type="button" onClick={() => void triggerInstall()} className="btn-primary px-2.5 py-1 text-xs">
            Install
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-[var(--text-muted)] hover:underline"
          >
            Later
          </button>
        </div>
      )}

      {showGuideModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="surface-card w-full max-w-md p-6 space-y-4 animate-page-enter">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-extrabold">Install CvSU Reviewer as an App</h2>
              </div>
              <button type="button" onClick={() => setShowGuideModal(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
              <p>
                Installing CvSU Reviewer lets you open it like a native app and study <strong>Learning Modules, 31-Day Plan, Quizzes, and Timer offline</strong>! (AI Chat with Hairo, Voice, and Cloud Sync require internet.)
              </p>
              <div className="rounded-lg bg-[var(--bg-muted)] p-3 space-y-1">
                <p className="font-bold text-[var(--text-primary)]">Android / Chrome / Edge:</p>
                <p>Tap browser menu (⋮) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
              </div>
              <div className="rounded-lg bg-[var(--bg-muted)] p-3 space-y-1">
                <p className="font-bold text-[var(--text-primary)]">iPhone / iPad (Safari):</p>
                <p>Tap the <strong>Share</strong> icon (□↑) → <strong>Add to Home Screen</strong>.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="btn-primary w-full py-2 text-xs"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </AppInstallContext.Provider>
  );
}
