import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { generateWithAiFailover, getProviderHealthSnapshots } from "@/lib/ai/providers";
import { CURRICULUM_CATEGORIES, STUDY_PHASES, STUDY_PLAN_DAYS } from "@/lib/curriculum/data";
import { getManilaNowInfo } from "@/lib/manila-time";

// Simple per-user sliding-window rate limiter (25 requests per 5 minutes)
const rateBucket = new Map<string, number[]>();
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 5 * 60_000;
  const recent = (rateBucket.get(userId) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 25) return false;
  recent.push(now);
  rateBucket.set(userId, recent);
  return true;
}

const AiRequestSchema = z.object({
  action: z.enum([
    "coach",
    "chat_quiz",
    "notebook_qa",
    "notebook_tool",
    "presentation",
    "ocr_analyze",
    "saved_learning_summary",
    "reflection_feedback",
    "recommend_study",
    "audio_overview",
  ]),
  categorySlug: z.string().optional(),
  prompt: z.string().max(8000).optional(),
  sources: z
    .array(
      z.object({
        title: z.string().max(200),
        content: z.string().max(12000),
      })
    )
    .optional(),
  toolKind: z.string().max(80).optional(),
  includePerformanceContext: z.boolean().optional(),
  imageBase64: z
    .object({
      mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      data: z.string().max(10_000_000),
    })
    .optional(),
});

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ providers: getProviderHealthSnapshots() });
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!checkRateLimit(user.id)) {
      return NextResponse.json(
        { error: "Rate limit reached. Please wait a couple of minutes before another AI request." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = AiRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid AI request payload." }, { status: 400 });
    }

    const req = parsed.data;
    const categoryInfo = CURRICULUM_CATEGORIES.find((c) => c.slug === req.categorySlug);
    const manilaNow = getManilaNowInfo();

    const scheduleSummary = STUDY_PLAN_DAYS.map(
      (d) => `Day ${d.dayNumber} (${d.date}, Phase ${d.phaseId}): ${d.title} [${d.categorySlugs.join(", ") || "logistics"}] — ${d.actionableDrill}`
    ).join("\n");

    const curriculumSummary = CURRICULUM_CATEGORIES.map(
      (c) => `- ${c.title} (${c.timeLimitMinutes}m, ${c.typicalItems}): Strategy=${c.strategyName}. Subtopics: ${c.subtopics.map((s) => s.title).join("; ")}`
    ).join("\n");

    let perfContextText = "";
    if (req.includePerformanceContext !== false && (req.action === "coach" || req.action === "chat_quiz" || req.action === "recommend_study" || req.action === "audio_overview")) {
      const [{ data: recentAttempts }, { data: dayStatuses }, { data: topicProg }, { data: sessions }, { data: learnings }] =
        await Promise.all([
          supabase
            .from("quiz_attempts")
            .select("category_slug, score_percent, weak_topics, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(8),
          supabase
            .from("study_day_statuses")
            .select("scheduled_date, status")
            .eq("user_id", user.id),
          supabase
            .from("topic_progress")
            .select("topic_slug, status")
            .eq("user_id", user.id),
          supabase
            .from("study_sessions")
            .select("active_seconds")
            .eq("user_id", user.id),
          supabase
            .from("saved_learnings")
            .select("title, category_slug")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

      const totalMinutes = Math.round(
        (sessions ?? []).reduce((a, s) => a + (s.active_seconds ?? 0), 0) / 60
      );
      const completedDays = (dayStatuses ?? []).filter((d) => d.status === "completed").map((d) => d.scheduled_date);
      const masteredTopics = (topicProg ?? []).filter((t) => t.status === "mastered").map((t) => t.topic_slug);

      perfContextText = `\nUser Live Study State (Asia/Manila today: ${manilaNow.dateKey}):
- Total tracked study time: ${totalMinutes} minutes
- Completed calendar dates: ${completedDays.join(", ") || "none yet"}
- Mastered topics: ${masteredTopics.join(", ") || "none yet"}
- Recent saved learnings: ${(learnings ?? []).map((l) => l.title).join("; ") || "none yet"}
- Recent quiz attempts:\n${
        (recentAttempts ?? []).length > 0
          ? (recentAttempts ?? [])
              .map(
                (a) =>
                  `  * ${a.category_slug}: ${a.score_percent}% (weak: ${(a.weak_topics ?? []).join(", ") || "none"})`
              )
              .join("\n")
          : "  * No quiz attempts yet"
      }`;
    }

    let systemPrompt =
      "You are Hairo, the friendly white-and-black tuxedo cat AI Tutor for CvSU Reviewer (working alongside the Flying Bird Study Coach). Format all replies clearly in clean Markdown (headings, bold key points, numbered steps, bullet points). Never present AI-generated questions as official CvSU exam items—always label them as practice questions. Show clear step-by-step working for calculations.";
    let userPrompt = req.prompt ?? "";
    let jsonMode = false;

    if (req.action === "coach") {
      systemPrompt += `\nYou have full access to the 31-Day CvSU Study Plan (Dec 5, 2026 - Jan 4, 2027), all 7 curriculum domains, and (when permitted) the learner's persisted progress. If the user asks what to study on any specific date (e.g., December 5), look up the exact day in the schedule below and explain the topic, objectives, and drill.\n\nPhases:\n${STUDY_PHASES.map((p) => `Phase ${p.id} (${p.dateRangeLabel}): ${p.title}`).join("\n")}\n\n31-Day Schedule:\n${scheduleSummary}\n\nCurriculum Domains:\n${curriculumSummary}${
        categoryInfo
          ? `\n\nActive Domain Focus: ${categoryInfo.title}. Key exam strategy: ${categoryInfo.strategyName} (${categoryInfo.strategySummary}).`
          : ""
      }${perfContextText}`;
    } else if (req.action === "chat_quiz") {
      systemPrompt += `\nGenerate an interactive mini-quiz right inside chat! Write a brief 1-sentence intro, then include EXACTLY ONE fenced code block labeled \`\`\`cvsu-quiz containing valid JSON with shape:\n{"title": string, "questions": [{"id": "q1", "type": "choice", "prompt": string, "options": [string, string, string, string]}, {"id": "q2", "type": "checkboxes", "prompt": string, "options": [string, string, string, string]}, {"id": "q3", "type": "word", "prompt": string, "placeholder": "Type answer..."}]}\nInclude 1 "choice" (choose letter), 1 "checkboxes" (check all matching boxes), and 1 "word" (apply a word or answer) question relevant to the requested topic. Do NOT reveal the answers yet—wait for the student to submit!${
        categoryInfo ? `\nActive Domain Focus: ${categoryInfo.title}.` : ""
      }`;
      userPrompt = req.prompt || `Create a 3-question interactive quiz on ${categoryInfo?.title ?? "CvSU Entrance Exam Aptitude"}.`;
    } else if (req.action === "audio_overview") {
      systemPrompt =
        "You are creating a clear, engaging 60-to-90-second spoken Audio Overview for a student studying for the CvSU Indang Entrance Exam. Write in natural spoken sentences without markdown symbols, tables, or bullet asterisks—easy to listen to via text-to-speech. Cover: (1) what today's topic is and why it matters on the 5-minute test, (2) the key rule or shortcut, (3) one quick mental example, and (4) one encouragement tip.";
      userPrompt = `${req.prompt ?? "Create a study audio overview."}\n\nRelevant Curriculum:\n${curriculumSummary}${perfContextText}`;
    } else if (req.action === "notebook_qa") {
      const srcBlock = (req.sources ?? [])
        .map((s, idx) => `[Source ${idx + 1}: ${s.title}]\n${s.content}`)
        .join("\n\n---\n\n");
      systemPrompt =
        "You are a strict source-grounded study notebook assistant. Answer ONLY using the provided notebook sources. Cite source titles in brackets like [Source 1: Title]. Clearly distinguish direct source facts from any helpful AI explanation. If the sources do not support the answer, explicitly state that the uploaded/saved notebook sources do not contain enough information to answer.";
      userPrompt = `Notebook Sources:\n${srcBlock || "(No sources provided)"}\n\nQuestion:\n${req.prompt ?? ""}`;
    } else if (req.action === "notebook_tool") {
      const srcBlock = (req.sources ?? [])
        .map((s, idx) => `[Source ${idx + 1}: ${s.title}]\n${s.content}`)
        .join("\n\n");
      systemPrompt =
        "You generate clean, structured educational study aids strictly grounded in the provided notebook sources. Use clear headings and bullet points.";
      userPrompt = `Tool requested: ${req.toolKind ?? "summary"}.\nSources:\n${srcBlock}\n\nAdditional instructions: ${req.prompt ?? "None"}`;
    } else if (req.action === "presentation") {
      jsonMode = true;
      systemPrompt =
        'Return strictly valid JSON with shape: {"title": string, "objectives": string[], "slides": [{"heading": string, "kind": "concept"|"steps"|"example"|"practice"|"summary", "bullets": string[], "workedStep"?: string, "diagramHint"?: string, "practiceQuestion"?: {"question": string, "answer": string}}]}. Keep each slide concise (3-5 bullets, no walls of text) and create 6-7 slides.';
      userPrompt = `Create a structured CvSU entrance exam lesson presentation about: ${req.prompt ?? "Misaligned decimal operations"}`;
    } else if (req.action === "ocr_analyze") {
      if (!req.imageBase64) {
        return NextResponse.json({ error: "Image payload required for OCR analysis." }, { status: 400 });
      }
      jsonMode = true;
      systemPrompt =
        'Extract all legible text from the uploaded study note photo accurately. Return strictly valid JSON: {"extractedText": string, "summary": string, "keyTerms": string[], "flashcards": [{"front": string, "back": string}]}.';
      userPrompt = "Transcribe this study note image, summarize it cleanly, list key terms, and generate up to 5 practice flashcards.";
    } else if (req.action === "saved_learning_summary") {
      systemPrompt =
        "Summarize the learner's study note into 3-4 crisp bullet points and 1 actionable exam tip. Keep the learner's meaning intact.";
    } else if (req.action === "reflection_feedback") {
      systemPrompt =
        "Review the student's study reflection constructively. Summarize their learning pattern and suggest 2 concrete next review steps without dismissing their own words.";
    } else if (req.action === "recommend_study") {
      systemPrompt =
        "You are an academic study advisor. Base recommendations ONLY on the provided persisted quiz/study metrics. Do not invent statistics. Clearly label your advice as AI-generated recommendations.";
      userPrompt = `${req.prompt ?? "Recommend my next highest-impact study focus."}${perfContextText}`;
    }

    const result = await generateWithAiFailover({
      systemPrompt,
      userPrompt,
      jsonMode,
      feature: req.action,
      imageBase64: req.imageBase64,
    });

    // Log usage safely without storing sensitive prompts
    await supabase.from("ai_usage_logs").insert({
      user_id: user.id,
      feature: req.action,
      provider_name: result.provider,
      model_name: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
      latency_ms: result.latencyMs,
      success: true,
    });

    return NextResponse.json({
      text: result.text,
      provider: result.provider,
      model: result.model,
      fallbackUsed: result.fallbackUsed,
      latencyMs: result.latencyMs,
      sourceLabel: "AI-generated",
    });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "AI services are currently unavailable. Non-AI study features continue to work.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}
