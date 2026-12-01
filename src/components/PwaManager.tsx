"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { WifiOff, Download } from "lucide-react";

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

export function PwaManager() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported/dev environments
      });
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

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-sm"
        >
          <WifiOff className="h-4 w-4 text-[var(--accent-gold)]" />
          <span>Offline mode: cached guides work; Supabase sync &amp; AI require connection.</span>
        </div>
      )}
      {installPrompt && !dismissed && (
        <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-3 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm shadow-sm">
          <Download className="h-4 w-4 text-[var(--brand-primary)]" />
          <span>Install CvSU Companion app</span>
          <button type="button" onClick={handleInstall} className="btn-primary px-2.5 py-1 text-xs">
            Install
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-xs text-[var(--text-muted)] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
