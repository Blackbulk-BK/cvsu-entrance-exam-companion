import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Name and password are required." }, { status: 400 });
    }

    const { identifier, password } = parsed.data;
    let emailToUse = identifier;
    const admin = createAdminSupabaseClient();

    if (!identifier.includes("@")) {
      const { data: profile } = await admin
        .from("profiles")
        .select("id, username, role")
        .ilike("username", identifier)
        .maybeSingle();

      if (!profile) {
        // Check if this user has a pending or rejected request
        const { data: pending } = await admin
          .from("account_requests")
          .select("status")
          .ilike("requested_name", identifier)
          .maybeSingle();

        if (pending?.status === "pending") {
          return NextResponse.json(
            { error: "Your account is pending approval by Blackbulk. Please check back once approved." },
            { status: 403 }
          );
        }
        if (pending?.status === "rejected") {
          return NextResponse.json(
            { error: "This account request was not approved by Blackbulk." },
            { status: 403 }
          );
        }
        return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
      }

      const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
      if (!authUser?.user?.email) {
        return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
      }
      emailToUse = authUser.user.email;
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, role, must_change_password, has_seen_onboarding")
      .eq("id", data.user.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      username: profile?.username ?? "Student",
      role: profile?.role ?? "student",
      mustChangePassword: Boolean(profile?.must_change_password),
      hasSeenOnboarding: Boolean(profile?.has_seen_onboarding),
    });
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
