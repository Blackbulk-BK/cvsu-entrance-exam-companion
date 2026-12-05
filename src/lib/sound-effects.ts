export type SoundEffect = "click" | "correct" | "wrong" | "levelup" | "flip" | "warning";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playSoftMarimba(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak = 0.08
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Gentle, rounded sine/marimba UI sound effects (no harsh square/sawtooth waves).
 */
export function triggerSoundEffect(effect: SoundEffect): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (effect === "click") {
      playSoftMarimba(ctx, 640, 0, 0.055, 0.045);
    } else if (effect === "flip") {
      playSoftMarimba(ctx, 520, 0, 0.06, 0.05);
      playSoftMarimba(ctx, 740, 0.045, 0.07, 0.05);
    } else if (effect === "correct") {
      playSoftMarimba(ctx, 523.25, 0, 0.12, 0.08);
      playSoftMarimba(ctx, 659.25, 0.07, 0.14, 0.08);
      playSoftMarimba(ctx, 783.99, 0.14, 0.22, 0.09);
    } else if (effect === "wrong") {
      playSoftMarimba(ctx, 330, 0, 0.13, 0.06);
      playSoftMarimba(ctx, 277.18, 0.09, 0.18, 0.055);
    } else if (effect === "warning") {
      playSoftMarimba(ctx, 698.46, 0, 0.12, 0.06);
      playSoftMarimba(ctx, 698.46, 0.16, 0.14, 0.06);
    } else if (effect === "levelup") {
      playSoftMarimba(ctx, 523.25, 0, 0.12, 0.085);
      playSoftMarimba(ctx, 659.25, 0.08, 0.12, 0.085);
      playSoftMarimba(ctx, 783.99, 0.16, 0.13, 0.09);
      playSoftMarimba(ctx, 1046.5, 0.24, 0.3, 0.11);
    }
  } catch {
    // Ignore restricted audio context errors
  }
}
