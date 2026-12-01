import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StudyPlanClient } from "@/components/StudyPlanClient";

export const dynamic = "force-dynamic";

export default async function StudyPlanPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: statuses }, { data: checklistStatus }] = await Promise.all([
    supabase
      .from("study_day_statuses")
      .select("scheduled_date, status")
      .eq("user_id", ctx.userId),
    supabase
      .from("study_day_statuses")
      .select("checklist_state")
      .eq("user_id", ctx.userId)
      .eq("scheduled_date", "2027-01-04")
      .maybeSingle(),
  ]);

  return (
    <StudyPlanClient
      userId={ctx.userId}
      completedDates={(statuses ?? []).filter((s) => s.status === "completed").map((s) => s.scheduled_date)}
      initialChecklist={(checklistStatus?.checklist_state as Record<string, boolean>) ?? {}}
    />
  );
}
