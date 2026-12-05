import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  APP_TIMEZONE,
  computeStudyStreak,
  toDateKeyInTimezone,
} from "../src/lib/manila-time";
import { scheduleNextReview } from "../src/lib/fsrs";
import { STUDY_PHASES, STUDY_PLAN_DAYS, CURRICULUM_CATEGORIES } from "../src/lib/curriculum/data";
import { generateQuestionsForCategory } from "../src/lib/assessment/generators";
import { validateQuestion } from "../src/lib/assessment/types";
import { computeDashboardMetrics } from "../src/lib/analytics";
import { CATEGORY_THEMES, computeXpSummary } from "../src/lib/gamification";
import { extractQuizFromMessage } from "../src/components/InteractiveChatQuiz";

describe("Manila Timezone & 31-Day Study Calendar", () => {
  it("converts UTC timestamp near midnight accurately to Asia/Manila", () => {
    // 2026-12-04T16:30:00Z is 2026-12-05T00:30:00+08:00 in Manila
    const d = new Date("2026-12-04T16:30:00Z");
    expect(toDateKeyInTimezone(d, APP_TIMEZONE)).toBe("2026-12-05");
  });

  it("covers exactly 31 days from Dec 5, 2026 to Jan 4, 2027 across 5 phases", () => {
    expect(STUDY_PHASES).toHaveLength(5);
    expect(STUDY_PLAN_DAYS).toHaveLength(31);
    expect(STUDY_PLAN_DAYS[0].date).toBe("2026-12-05");
    expect(STUDY_PLAN_DAYS[0].title).toContain("Baseline Diagnostic");
    expect(STUDY_PLAN_DAYS[30].date).toBe("2027-01-04");
    expect(STUDY_PLAN_DAYS[30].title).toContain("Logistics Check");
  });

  it("computes consecutive study streaks accurately", () => {
    expect(computeStudyStreak(["2026-12-05", "2026-12-06", "2026-12-07"], "2026-12-07")).toBe(3);
    expect(computeStudyStreak(["2026-12-05", "2026-12-07"], "2026-12-07")).toBe(1);
    expect(computeStudyStreak(["2026-12-01"], "2026-12-07")).toBe(0);
  });
});

describe("FSRS Spaced Repetition Scheduler", () => {
  it("schedules shorter intervals for Again/Hard than Good/Easy", () => {
    const now = new Date("2026-12-06T08:00:00Z");
    const again = scheduleNextReview({}, "again", now);
    const hard = scheduleNextReview({}, "hard", now);
    const good = scheduleNextReview({}, "good", now);
    const easy = scheduleNextReview({}, "easy", now);

    expect(again.intervalDays).toBeLessThan(hard.intervalDays);
    expect(hard.intervalDays).toBeLessThan(good.intervalDays);
    expect(good.intervalDays).toBeLessThan(easy.intervalDays);
    expect(again.lapses).toBe(1);
    expect(easy.reps).toBe(1);
  });

  it("increases stability after repeated Good reviews", () => {
    const first = scheduleNextReview({}, "good", new Date("2026-12-06T08:00:00Z"));
    const second = scheduleNextReview(first, "good", new Date("2026-12-08T08:00:00Z"));
    expect(second.stability).toBeGreaterThan(first.stability);
    expect(second.reps).toBe(2);
  });
});

describe("Assessment Generators & Validation", () => {
  it("generates validated questions for all 7 curriculum domains", () => {
    for (const cat of CURRICULUM_CATEGORIES) {
      const qs = generateQuestionsForCategory(cat.slug, 10);
      expect(qs.length).toBeGreaterThanOrEqual(5);
      for (const q of qs) {
        const res = validateQuestion(q);
        expect(res.valid, `${cat.slug}: ${res.reason}`).toBe(true);
      }
    }
  });

  it("generates 100-item Clerical Speed Same/Different sprints cleanly", () => {
    const sprint = generateQuestionsForCategory("clerical", 100);
    expect(sprint).toHaveLength(100);
    expect(sprint.every((q) => q.options.includes("Same") && q.options.includes("Different"))).toBe(true);
  });
});

describe("Dashboard Analytics (Zero Fabricated Data)", () => {
  it("returns null accuracy/readiness when no records exist", () => {
    const m = computeDashboardMetrics(
      {
        sessions: [],
        dayStatuses: [],
        topicProgress: [],
        quizAttempts: [],
        examAttempts: [],
        flashcardReviews: [],
      },
      "2026-12-05"
    );
    expect(m.totalTrackedMinutes).toBe(0);
    expect(m.overallAccuracyPct).toBeNull();
    expect(m.readiness.hasSufficientData).toBe(false);
    expect(m.readiness.score).toBeNull();
  });

  it("computes genuine metrics when sessions and quiz attempts exist", () => {
    const m = computeDashboardMetrics(
      {
        sessions: [{ active_seconds: 1800, ended_at: "2026-12-05T10:00:00+08:00", category_slug: "numerical" }],
        dayStatuses: [{ scheduled_date: "2026-12-05", status: "completed" }],
        topicProgress: [{ category_slug: "numerical", topic_slug: "num-decimals", status: "mastered", mastery_score: 100 }],
        quizAttempts: [
          {
            category_slug: "numerical",
            total_questions: 20,
            correct_count: 16,
            score_percent: 80,
            duration_seconds: 240,
            created_at: "2026-12-05T10:15:00+08:00",
            mode: "timed_5min",
          },
        ],
        examAttempts: [],
        flashcardReviews: [{ reviewed_at: "2026-12-05T10:20:00+08:00", rating: "good" }],
      },
      "2026-12-05"
    );
    expect(m.totalTrackedMinutes).toBe(30);
    expect(m.topicsCompleted).toBe(1);
    expect(m.questionsAnswered).toBe(20);
    expect(m.overallAccuracyPct).toBe(80);
    expect(m.studyStreakDays).toBe(1);
    expect(m.readiness.hasSufficientData).toBe(true);
    expect(m.readiness.score).toBeGreaterThan(0);
  });
});

describe("Gamification XP & Category Color Themes", () => {
  it("computes XP and level deterministically from real metrics", () => {
    const zero = computeXpSummary({ trackedMinutes: 0, questionsAnswered: 0, completedDays: 0, flashcardsReviewed: 0 });
    expect(zero.totalXp).toBe(0);
    expect(zero.level).toBe(1);

    const active = computeXpSummary({ trackedMinutes: 30, questionsAnswered: 20, completedDays: 1, flashcardsReviewed: 10 });
    expect(active.totalXp).toBe(30 * 10 + 20 * 15 + 60 + 50);
    expect(active.level).toBe(3);
  });

  it("provides vibrant vector color themes for all 7 curriculum domains", () => {
    for (const cat of CURRICULUM_CATEGORIES) {
      expect(CATEGORY_THEMES[cat.slug]).toBeDefined();
      expect(CATEGORY_THEMES[cat.slug].accentHex).toMatch(/^#/);
    }
  });
});

describe("Interactive Chat Quiz Parser", () => {
  it("parses cvsu-quiz blocks with choice, checkboxes, and word items cleanly", () => {
    const sample = `Here is your mini quiz!\n\`\`\`cvsu-quiz\n{"title":"Quick Check","questions":[{"id":"q1","type":"choice","prompt":"2 + 2","options":["3","4","5","6"]},{"id":"q2","type":"checkboxes","prompt":"Pick evens","options":["2","3","4"]},{"id":"q3","type":"word","prompt":"Antonym of happy"}]}\n\`\`\``;
    const res = extractQuizFromMessage(sample);
    expect(res.cleanMarkdown).toBe("Here is your mini quiz!");
    expect(res.quiz?.title).toBe("Quick Check");
    expect(res.quiz?.questions).toHaveLength(3);
  });
});

describe("Security & RLS Verification", () => {
  it("enables Row Level Security across all user tables in migration 001", () => {
    const sql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/001_initial_schema.sql"),
      "utf8"
    );
    const requiredTables = [
      "profiles",
      "user_preferences",
      "study_day_statuses",
      "study_tasks",
      "topic_progress",
      "study_sessions",
      "quiz_attempts",
      "mistake_entries",
      "exam_attempts",
      "exam_sections",
      "exam_answers",
      "flashcard_decks",
      "flashcards",
      "flashcard_reviews",
      "notebooks",
      "notebook_sources",
      "notes",
      "note_attachments",
      "saved_learnings",
      "learning_reflections",
      "user_goals",
      "shared_resources",
    ];
    for (const tbl of requiredTables) {
      expect(sql).toContain(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`);
    }
  });

  it("never exposes server-only secrets in client-side source files", () => {
    const srcFiles = [
      "src/lib/supabase/client.ts",
      "src/components/AppShell.tsx",
      "src/components/SettingsClient.tsx",
    ];
    for (const rel of srcFiles) {
      const content = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(content).not.toContain("GROQ_API_KEY");
      expect(content).not.toContain("GEMINI_API_KEY");
      expect(content).not.toContain("SUPABASE_ACCESS_TOKEN");
    }
  });
});
