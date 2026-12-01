import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  FlashcardsClient,
  type DeckRecord,
  type FlashcardRecord,
} from "@/components/FlashcardsClient";

export const dynamic = "force-dynamic";

export default async function FlashcardsPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: decks }, { data: cards }] = await Promise.all([
    supabase
      .from("flashcard_decks")
      .select("id, title, category_slug, is_shared")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: true }),
    supabase
      .from("flashcards")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("due_at", { ascending: true }),
  ]);

  return (
    <FlashcardsClient
      userId={ctx.userId}
      initialDecks={(decks ?? []) as DeckRecord[]}
      initialCards={(cards ?? []) as FlashcardRecord[]}
    />
  );
}
