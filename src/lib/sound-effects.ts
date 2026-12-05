export type SoundEffect = "click" | "correct" | "wrong" | "levelup" | "flip" | "warning";

/**
 * Sound effects disabled in favor of Fish Audio / Gemini neural voice narration.
 */
export function triggerSoundEffect(_effect: SoundEffect): void {
  void _effect;
}
