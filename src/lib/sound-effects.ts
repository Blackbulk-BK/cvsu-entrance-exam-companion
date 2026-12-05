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

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.12
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Plays crisp, playful synthesized Web Audio effects with zero external asset dependencies.
 */
export function triggerSoundEffect(effect: SoundEffect): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (effect === "click") {
      playTone(ctx, 560, 0, 0.06, "triangle", 0.07);
    } else if (effect === "flip") {
      playTone(ctx, 440, 0, 0.06, "sine", 0.07);
      playTone(ctx, 660, 0.05, 0.07, "sine", 0.07);
    } else if (effect === "correct") {
      playTone(ctx, 523.25, 0, 0.11, "triangle", 0.12); // C5
      playTone(ctx, 659.25, 0.08, 0.14, "triangle", 0.12); // E5
      playTone(ctx, 783.99, 0.16, 0.2, "triangle", 0.14); // G5
    } else if (effect === "wrong") {
      playTone(ctx, 260, 0, 0.14, "sawtooth", 0.06);
      playTone(ctx, 210, 0.1, 0.18, "sawtooth", 0.06);
    } else if (effect === "warning") {
      playTone(ctx, 740, 0, 0.12, "square", 0.06);
      playTone(ctx, 740, 0.18, 0.12, "square", 0.06);
    } else if (effect === "levelup") {
      playTone(ctx, 523.25, 0, 0.12, "triangle", 0.13); // C5
      playTone(ctx, 659.25, 0.09, 0.12, "triangle", 0.13); // E5
      playTone(ctx, 783.99, 0.18, 0.12, "triangle", 0.13); // G5
      playTone(ctx, 1046.5, 0.27, 0.32, "triangle", 0.16); // C6
    }
  } catch {
    // Ignore audio context errors on restricted devices
  }
}
