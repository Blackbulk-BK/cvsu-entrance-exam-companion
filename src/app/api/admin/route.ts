import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";

const ActionSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
});

async function verifyAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") return null;
  return profile;
}

export async function POST(request: Request) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid decision request." }, { status: 400 });
    }

    const admin = createAdminSupabaseClient();
    const { data: reqRow } = await admin
      .from("account_requests")
      .select("*")
      .eq("id", parsed.data.requestId)
      .maybeSingle();

    if (!reqRow || reqRow.status !== "pending") {
      return NextResponse.json({ error: "Pending request not found." }, { status: 404 });
    }

    if (parsed.data.decision === "approve") {
      if (!reqRow.auth_user_id) {
        return NextResponse.json({ error: "Auth user record missing." }, { status: 400 });
      }
      const { error: unbanErr } = await admin.auth.admin.updateUserById(reqRow.auth_user_id, {
        ban_duration: "none",
        email_confirm: true,
        user_metadata: {
          username: reqRow.requested_name,
          display_name: reqRow.requested_name,
          role: "student",
          must_change_password: false,
          approval_status: "approved",
        },
      });
      if (unbanErr) {
        return NextResponse.json({ error: unbanErr.message }, { status: 500 });
      }

      await admin.from("profiles").upsert({
        id: reqRow.auth_user_id,
        username: reqRow.requested_name,
        display_name: reqRow.requested_name,
        role: "student",
        must_change_password: false,
        has_seen_onboarding: false,
      });

      await admin.from("user_preferences").upsert({
        user_id: reqRow.auth_user_id,
        timezone: "Asia/Manila",
        cycle_start_date: "2026-12-05",
        cycle_end_date: "2027-01-04",
      });

      await admin
        .from("account_requests")
        .update({
          status: "approved",
          reviewed_by: adminProfile.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", reqRow.id);

      return NextResponse.json({ ok: true, status: "approved" });
    }

    // Reject
    if (reqRow.auth_user_id) {
      await admin.auth.admin.deleteUser(reqRow.auth_user_id);
    }
    await admin
      .from("account_requests")
      .update({
        status: "rejected",
        reviewed_by: adminProfile.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reqRow.id);

    return NextResponse.json({ ok: true, status: "rejected" });
  } catch {
    return NextResponse.json({ error: "Admin action failed." }, { status: 500 });
  }
}
