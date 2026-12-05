"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import { triggerSoundEffect, type SoundEffect } from "@/lib/sound-effects";

interface SoundContextValue {
  muted: boolean;
  toggleMute: () => void;
  play: (effect: SoundEffect) => void;
}

const SoundContext = createContext<SoundContextValue>({
  muted: false,
  toggleMute: () => {},
  play: () => {},
});

const listeners = new Set<() => void>();

function subscribeMute(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getMuteSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("cvsu_sound_muted") === "true";
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const muted = useSyncExternalStore(subscribeMute, getMuteSnapshot, () => false);

  const toggleMute = () => {
    const next = !muted;
    window.localStorage.setItem("cvsu_sound_muted", String(next));
    listeners.forEach((l) => l());
    if (!next) triggerSoundEffect("click");
  };

  const play = (effect: SoundEffect) => {
    if (!muted) {
      triggerSoundEffect(effect);
    }
  };

  return (
    <SoundContext.Provider value={{ muted, toggleMute, play }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  return useContext(SoundContext);
}
