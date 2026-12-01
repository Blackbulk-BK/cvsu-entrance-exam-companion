import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { QuizzesClient, type MistakeRecord } from "@/components/QuizzesClient";

export const dynamic = "force-dynamic";

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;

  const { data: mistakes } = await supabase
    .from("mistake_entries")
    .select("id, category_slug, question_prompt, selected_answer, correct_answer, explanation, resolved")
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <QuizzesClient
      userId={ctx.userId}
      initialCategory={params.category}
      initialMistakes={(mistakes ?? []) as MistakeRecord[]}
    />
  );
}
