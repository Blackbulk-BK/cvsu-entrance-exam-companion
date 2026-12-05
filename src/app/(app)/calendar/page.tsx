import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEFAULT_CYCLE_END, DEFAULT_CYCLE_START, getManilaNowInfo } from "@/lib/manila-time";
import {
  StudyCalendarClient,
  type DayStatusRecord,
  type RecoveryTaskRecord,
} from "@/components/StudyCalendarClient";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; autostart?: string }>;
}) {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;
  const manila = getManilaNowInfo();

  const [{ data: statuses }, { data: tasks }, { data: prefs }] = await Promise.all([
    supabase
      .from("study_day_statuses")
      .select("scheduled_date, status, rescheduled_to")
      .eq("user_id", ctx.userId),
    supabase
      .from("study_tasks")
      .select("id, title, target_date, original_missed_date, status")
      .eq("user_id", ctx.userId)
      .eq("is_recovery_task", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("user_preferences")
      .select("cycle_start_date, cycle_end_date")
      .eq("user_id", ctx.userId)
      .maybeSingle(),
  ]);

  return (
    <StudyCalendarClient
      userId={ctx.userId}
      todayKey={manila.dateKey}
      initialSelectedDate={params.date}
      autoStartStudy={params.autostart === "1"}
      initialStatuses={(statuses ?? []) as DayStatusRecord[]}
      initialRecoveryTasks={(tasks ?? []) as RecoveryTaskRecord[]}
      cycleStart={prefs?.cycle_start_date ?? DEFAULT_CYCLE_START}
      cycleEnd={prefs?.cycle_end_date ?? DEFAULT_CYCLE_END}
    />
  );
}
