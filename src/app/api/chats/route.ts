import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const SaveChatSchema = z.object({
  contextKey: z.string().trim().min(1).max(100),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(20000),
  meta: z.string().max(300).optional(),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const contextKey = url.searchParams.get("contextKey") ?? "coach-main";

  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, role, content, meta, created_at")
    .eq("user_id", user.id)
    .eq("context_key", contextKey)
    .order("created_at", { ascending: true })
    .limit(80);

  if (error) return NextResponse.json({ messages: [] });
  return NextResponse.json({ messages: data ?? [] });
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = SaveChatSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });

    const { data, error } = await supabase
      .from("chat_messages")
      .insert({
        user_id: user.id,
        context_key: parsed.data.contextKey,
        role: parsed.data.role,
        content: parsed.data.content,
        meta: parsed.data.meta ?? "",
      })
      .select("id, role, content, meta, created_at")
      .single();

    if (error) return NextResponse.json({ error: "Failed to save chat" }, { status: 500 });
    return NextResponse.json({ message: data });
  } catch {
    return NextResponse.json({ error: "Failed to save chat" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const contextKey = url.searchParams.get("contextKey");
  if (!contextKey) return NextResponse.json({ error: "Missing contextKey" }, { status: 400 });

  await supabase
    .from("chat_messages")
    .delete()
    .eq("user_id", user.id)
    .eq("context_key", contextKey);

  return NextResponse.json({ ok: true });
}
