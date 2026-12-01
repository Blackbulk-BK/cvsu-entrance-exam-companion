import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CoachClient } from "@/components/CoachClient";

export const dynamic = "force-dynamic";

export default async function CoachPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;

  const { data } = await supabase
    .from("lesson_presentations")
    .select("id, title, slides_json")
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <CoachClient
      userId={ctx.userId}
      initialCategory={params.category}
      savedPresentations={data ?? []}
    />
  );
}
