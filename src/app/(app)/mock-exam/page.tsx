import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MockExamClient } from "@/components/MockExamClient";

export const dynamic = "force-dynamic";

export default async function MockExamPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("exam_attempts")
    .select("id, config_type, total_questions, total_correct, overall_percent, completed_at")
    .eq("user_id", ctx.userId)
    .eq("status", "completed")
    .order("completed_at", { ascending: false })
    .limit(10);

  return <MockExamClient userId={ctx.userId} pastExams={data ?? []} />;
}
