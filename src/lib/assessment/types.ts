import type { CategorySlug, SourceTransparencyTag } from "@/lib/curriculum/data";

export type QuestionFormat =
  | "multiple_choice"
  | "same_different"
  | "clerical_pair"
  | "figure_svg"
  | "spatial_svg"
  | "mechanical_svg";

export interface AssessmentQuestion {
  id: string;
  categorySlug: CategorySlug;
  topicSlug: string;
  format: QuestionFormat;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  pairLeft?: string;
  pairRight?: string;
  svgMarkup?: string;
  options: string[];
  correctOption: string;
  explanation: string;
  strategyHint: string;
  sourceTag: SourceTransparencyTag;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Validates that every generated or curated question has distinct options,
 * a matching answer key, and a non-empty explanation before display.
 */
export function validateQuestion(q: AssessmentQuestion): ValidationResult {
  if (!q.id || !q.prompt.trim()) {
    return { valid: false, reason: "Missing id or prompt" };
  }
  if (!Array.isArray(q.options) || q.options.length < 2) {
    return { valid: false, reason: "Requires at least 2 options" };
  }
  const uniqueOpts = new Set(q.options.map((o) => o.trim()));
  if (uniqueOpts.size !== q.options.length) {
    return { valid: false, reason: "Duplicate options detected" };
  }
  if (!q.options.includes(q.correctOption)) {
    return { valid: false, reason: "correctOption not found in options" };
  }
  if (!q.explanation || q.explanation.trim().length < 5) {
    return { valid: false, reason: "Explanation is missing or too short" };
  }
  return { valid: true };
}
