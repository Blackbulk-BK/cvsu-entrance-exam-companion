import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  NotesClient,
  type AttachmentRecord,
  type NoteRecord,
} from "@/components/NotesClient";

export const dynamic = "force-dynamic";

export default async function NotesPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: notes }, { data: attachments }] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("note_attachments")
      .select("id, note_id, file_name, storage_path, ocr_verified_text, ai_summary, key_terms")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <NotesClient
      userId={ctx.userId}
      initialNotes={(notes ?? []) as NoteRecord[]}
      initialAttachments={(attachments ?? []) as AttachmentRecord[]}
    />
  );
}
