import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { generateWithAiFailover, getProviderHealthSnapshots } from "@/lib/ai/providers";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";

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
    "notebook_qa",
    "notebook_tool",
    "presentation",
    "ocr_analyze",
    "saved_learning_summary",
    "reflection_feedback",
    "recommend_study",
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

    let perfContextText = "";
    if (req.includePerformanceContext) {
      const { data: recentAttempts } = await supabase
        .from("quiz_attempts")
        .select("category_slug, score_percent, weak_topics, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(8);

      if (recentAttempts && recentAttempts.length > 0) {
        perfContextText = `\nUser recent quiz performance (persisted records):\n${recentAttempts
          .map(
            (a) =>
              `- ${a.category_slug}: ${a.score_percent}% (weak topics: ${(a.weak_topics ?? []).join(", ") || "none logged"})`
          )
          .join("\n")}`;
      }
    }

    let systemPrompt =
      "You are the CvSU Entrance Exam Companion AI Tutor. Be accurate, clear, and concise. Never present AI-generated questions as official CvSU exam items—always label them as practice questions. Show clear step-by-step working for calculations.";
    let userPrompt = req.prompt ?? "";
    let jsonMode = false;

    if (req.action === "coach") {
      systemPrompt += `\nFollow this structured coaching workflow when teaching or guiding:\n1. Introduce topic & learning objectives.\n2. Explain essential concepts and rules.\n3. Show worked examples.\n4. Give guided practice (labeled Practice Question).\n5. Check understanding / highlight traps.\n6. Suggest next study activity and offer key takeaways to save.${
        categoryInfo
          ? `\nSelected domain: ${categoryInfo.title}. Key exam strategy: ${categoryInfo.strategyName} (${categoryInfo.strategySummary}).`
          : ""
      }${perfContextText}`;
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
