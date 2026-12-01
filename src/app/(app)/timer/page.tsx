import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { TimerClient, type SessionRecord } from "@/components/TimerClient";

export const dynamic = "force-dynamic";

export default async function TimerPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("study_sessions")
    .select("id, mode, category_slug, active_seconds, ended_at, notes")
    .eq("user_id", ctx.userId)
    .order("ended_at", { ascending: false })
    .limit(20);

  return <TimerClient userId={ctx.userId} initialSessions={(data ?? []) as SessionRecord[]} />;
}
