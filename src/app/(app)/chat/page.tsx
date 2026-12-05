import { redirect } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { DirectChatClient, type DirectMessageItem } from "@/components/DirectChatClient";

export default async function DirectChatPage() {
  const ctx = await requireAuthenticatedContext();
  if (ctx.username !== "Chen" && ctx.username !== "Yoni") {
    redirect("/dashboard");
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("direct_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(120);

  const admin = createAdminSupabaseClient();
  const enriched: DirectMessageItem[] = await Promise.all(
    (data ?? []).map(async (msg) => {
      let attachmentUrl: string | null = null;
      if (msg.attachment_path) {
        const { data: signed } = await admin.storage
          .from("direct-chat-media")
          .createSignedUrl(msg.attachment_path, 3600);
        attachmentUrl = signed?.signedUrl ?? null;
      }
      return { ...(msg as DirectMessageItem), attachment_url: attachmentUrl };
    })
  );

  return (
    <DirectChatClient
      currentUsername={ctx.username as "Chen" | "Yoni"}
      initialMessages={enriched}
    />
  );
}
