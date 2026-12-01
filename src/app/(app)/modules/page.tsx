import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ModulesClient } from "@/components/ModulesClient";

export const dynamic = "force-dynamic";

export default async function ModulesPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("topic_progress")
    .select("topic_slug, status")
    .eq("user_id", ctx.userId);

  const initialStates: Record<string, "not_started" | "in_progress" | "mastered"> = {};
  for (const row of data ?? []) {
    initialStates[row.topic_slug] = row.status as "not_started" | "in_progress" | "mastered";
  }

  return <ModulesClient userId={ctx.userId} initialTopicStates={initialStates} />;
}
