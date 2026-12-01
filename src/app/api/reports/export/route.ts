import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { APP_TIMEZONE, toDateKeyInTimezone } from "@/lib/manila-time";

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const period = url.searchParams.get("period") ?? "overall";

  const [{ data: sessions }, { data: quizzes }, { data: exams }] = await Promise.all([
    supabase
      .from("study_sessions")
      .select("mode, category_slug, active_seconds, started_at, ended_at")
      .eq("user_id", user.id)
      .order("ended_at", { ascending: false }),
    supabase
      .from("quiz_attempts")
      .select("category_slug, mode, total_questions, correct_count, score_percent, duration_seconds, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("exam_attempts")
      .select("config_type, status, total_questions, total_correct, overall_percent, started_at, completed_at")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
  ]);

  const rows: string[] = [];
  rows.push(`# CvSU Entrance Exam Companion Report (Period: ${period} | Timezone: ${APP_TIMEZONE} | Exported: ${toDateKeyInTimezone(new Date(), APP_TIMEZONE)})`);
  rows.push("record_type,category_or_config,mode_or_status,score_or_minutes,total_items,correct_items,timestamp_manila");

  for (const s of sessions ?? []) {
    rows.push(
      [
        "study_session",
        s.category_slug ?? "general",
        s.mode,
        `${Math.round((s.active_seconds ?? 0) / 60)} min`,
        "",
        "",
        toDateKeyInTimezone(new Date(s.ended_at), APP_TIMEZONE),
      ]
        .map(csvEscape)
        .join(",")
    );
  }

  for (const q of quizzes ?? []) {
    rows.push(
      [
        "quiz_attempt",
        q.category_slug,
        q.mode,
        `${q.score_percent}%`,
        q.total_questions,
        q.correct_count,
        toDateKeyInTimezone(new Date(q.created_at), APP_TIMEZONE),
      ]
        .map(csvEscape)
        .join(",")
    );
  }

  for (const e of exams ?? []) {
    rows.push(
      [
        "mock_exam",
        e.config_type,
        e.status,
        `${e.overall_percent}%`,
        e.total_questions,
        e.total_correct,
        toDateKeyInTimezone(new Date(e.completed_at ?? e.started_at), APP_TIMEZONE),
      ]
        .map(csvEscape)
        .join(",")
    );
  }

  return new NextResponse(rows.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cvsu-report-${period}.csv"`,
    },
  });
}
