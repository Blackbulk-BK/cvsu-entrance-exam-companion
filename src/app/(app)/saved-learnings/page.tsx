import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  SavedLearningsClient,
  type ReflectionRecord,
  type SavedLearningRecord,
} from "@/components/SavedLearningsClient";

export const dynamic = "force-dynamic";

export default async function SavedLearningsPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: learnings }, { data: reflections }] = await Promise.all([
    supabase
      .from("saved_learnings")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("learning_reflections")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <SavedLearningsClient
      userId={ctx.userId}
      initialLearnings={(learnings ?? []) as SavedLearningRecord[]}
      initialReflections={(reflections ?? []) as ReflectionRecord[]}
    />
  );
}
