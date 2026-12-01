import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SharedSpaceClient, type SharedItem } from "@/components/SharedSpaceClient";

export const dynamic = "force-dynamic";

export default async function SharedPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: partner }, { data: myNotes }, { data: myDecks }, { data: shared }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name")
        .neq("id", ctx.userId)
        .limit(1)
        .maybeSingle(),
      supabase.from("notes").select("id, title").eq("user_id", ctx.userId),
      supabase.from("flashcard_decks").select("id, title").eq("user_id", ctx.userId),
      supabase
        .from("shared_resources")
        .select("*")
        .or(`owner_id.eq.${ctx.userId},shared_with_user_id.eq.${ctx.userId}`)
        .order("created_at", { ascending: false }),
    ]);

  return (
    <SharedSpaceClient
      userId={ctx.userId}
      username={ctx.username}
      partnerName={partner?.display_name ?? null}
      myNotes={myNotes ?? []}
      myDecks={myDecks ?? []}
      initialShared={(shared ?? []) as SharedItem[]}
    />
  );
}
