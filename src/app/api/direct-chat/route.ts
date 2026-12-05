import { NextResponse } from "next/server";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "audio/mpeg",
  "audio/wav",
  "audio/webm",
  "application/pdf",
  "text/plain",
  "text/markdown",
]);
const MAX_BYTES = 50 * 1024 * 1024; // 50 MB for videos/images/docs

async function requireChenOrYoni() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || (profile.username !== "Chen" && profile.username !== "Yoni")) {
    return null;
  }
  return { supabase, userId: user.id, username: profile.username as "Chen" | "Yoni" };
}

export async function GET() {
  const ctx = await requireChenOrYoni();
  if (!ctx) {
    return NextResponse.json({ error: "Direct chat is strictly restricted to Chen and Yoni." }, { status: 403 });
  }

  const { data, error } = await ctx.supabase
    .from("direct_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(120);

  if (error) {
    return NextResponse.json({ error: "Failed to load messages." }, { status: 500 });
  }

  const admin = createAdminSupabaseClient();
  const enriched = await Promise.all(
    (data ?? []).map(async (msg) => {
      let attachmentUrl: string | null = null;
      if (msg.attachment_path) {
        const { data: signed } = await admin.storage
          .from("direct-chat-media")
          .createSignedUrl(msg.attachment_path, 3600);
        attachmentUrl = signed?.signedUrl ?? null;
      }
      return { ...msg, attachment_url: attachmentUrl };
    })
  );

  return NextResponse.json({ messages: enriched });
}

export async function POST(request: Request) {
  try {
    const ctx = await requireChenOrYoni();
    if (!ctx) {
      return NextResponse.json({ error: "Direct chat is strictly restricted to Chen and Yoni." }, { status: 403 });
    }

    const formData = await request.formData();
    const bodyText = String(formData.get("body") ?? "").trim().slice(0, 4000);
    const file = formData.get("file");

    if (!bodyText && !(file instanceof File)) {
      return NextResponse.json({ error: "Message text or attachment is required." }, { status: 400 });
    }

    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;
    let attachmentMime: string | null = null;
    let attachmentSize: number | null = null;
    let attachmentUrl: string | null = null;

    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_MIME.has(file.type)) {
        return NextResponse.json(
          { error: "Unsupported file type. Allowed: Images, Videos (MP4/WebM/MOV), Audio, PDF, TXT, MD." },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: "Attachment must be 50 MB or smaller." }, { status: 400 });
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
      attachmentPath = `${ctx.username}/${Date.now()}-${safeName}`;
      attachmentName = safeName;
      attachmentMime = file.type;
      attachmentSize = file.size;

      const buf = await file.arrayBuffer();
      const { error: upErr } = await ctx.supabase.storage
        .from("direct-chat-media")
        .upload(attachmentPath, buf, { contentType: file.type, upsert: false });

      if (upErr) {
        return NextResponse.json({ error: "Failed to upload attachment." }, { status: 500 });
      }

      const admin = createAdminSupabaseClient();
      const { data: signed } = await admin.storage
        .from("direct-chat-media")
        .createSignedUrl(attachmentPath, 3600);
      attachmentUrl = signed?.signedUrl ?? null;
    }

    const { data: inserted, error: insErr } = await ctx.supabase
      .from("direct_messages")
      .insert({
        sender_id: ctx.userId,
        sender_username: ctx.username,
        body: bodyText,
        attachment_path: attachmentPath,
        attachment_name: attachmentName,
        attachment_mime: attachmentMime,
        attachment_size: attachmentSize,
      })
      .select("*")
      .single();

    if (insErr || !inserted) {
      return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
    }

    return NextResponse.json({
      message: { ...inserted, attachment_url: attachmentUrl },
    });
  } catch {
    return NextResponse.json({ error: "Failed to send direct message." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const ctx = await requireChenOrYoni();
  if (!ctx) {
    return NextResponse.json({ error: "Direct chat is strictly restricted to Chen and Yoni." }, { status: 403 });
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing message id" }, { status: 400 });

  await ctx.supabase
    .from("direct_messages")
    .delete()
    .eq("id", id)
    .eq("sender_id", ctx.userId);

  return NextResponse.json({ ok: true });
}
