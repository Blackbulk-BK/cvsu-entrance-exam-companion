import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ShareSchema = z.object({
  resourceType: z.enum([
    "note",
    "flashcard_deck",
    "saved_learning",
    "goal",
    "calendar_event",
    "study_invite",
    "encouragement",
    "resource_link",
  ]),
  resourceId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  payload: z.record(z.string(), z.unknown()).optional(),
  permission: z.enum(["read", "collaborate"]).optional(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = ShareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid share request." }, { status: 400 });
    }

    // Find the partner profile (Chen <-> Yoni)
    const { data: partner } = await supabase
      .from("profiles")
      .select("id, username")
      .neq("id", user.id)
      .limit(1)
      .maybeSingle();

    if (!partner) {
      return NextResponse.json(
        { error: "Partner account has not been provisioned yet." },
        { status: 404 }
      );
    }

    const { resourceType, resourceId, title, payload, permission } = parsed.data;

    // If sharing a specific note or deck, verify ownership first and mark is_shared = true
    if (resourceType === "note" && resourceId) {
      const { data: updated, error } = await supabase
        .from("notes")
        .update({ is_shared: true })
        .eq("id", resourceId)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();
      if (error || !updated) {
        return NextResponse.json({ error: "Cannot share note you do not own." }, { status: 403 });
      }
    }
    if (resourceType === "flashcard_deck" && resourceId) {
      const { data: updated, error } = await supabase
        .from("flashcard_decks")
        .update({ is_shared: true })
        .eq("id", resourceId)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();
      if (error || !updated) {
        return NextResponse.json({ error: "Cannot share deck you do not own." }, { status: 403 });
      }
    }

    const { data, error } = await supabase
      .from("shared_resources")
      .insert({
        owner_id: user.id,
        shared_with_user_id: partner.id,
        resource_type: resourceType,
        resource_id: resourceId ?? null,
        title,
        payload: payload ?? {},
        permission: permission ?? "read",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Failed to share item." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, shared: data });
  } catch {
    return NextResponse.json({ error: "Share request failed." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const { error } = await supabase
    .from("shared_resources")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) return NextResponse.json({ error: "Failed to revoke share" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
