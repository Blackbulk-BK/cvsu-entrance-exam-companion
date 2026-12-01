import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  NotebookClient,
  type NotebookRecord,
  type NotebookSourceRecord,
} from "@/components/NotebookClient";

export const dynamic = "force-dynamic";

export default async function NotebookPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: notebooks }, { data: sources }] = await Promise.all([
    supabase
      .from("notebooks")
      .select("id, title, category_slug")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("notebook_sources")
      .select("id, notebook_id, title, source_kind, content_text, tags, bookmarked")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <NotebookClient
      userId={ctx.userId}
      initialNotebooks={(notebooks ?? []) as NotebookRecord[]}
      initialSources={(sources ?? []) as NotebookSourceRecord[]}
    />
  );
}
