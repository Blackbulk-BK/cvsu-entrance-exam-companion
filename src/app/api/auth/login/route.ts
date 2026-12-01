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
      return NextResponse.json({ error: "Username/email and password are required." }, { status: 400 });
    }

    const { identifier, password } = parsed.data;
    let emailToUse = identifier;

    if (!identifier.includes("@")) {
      const normalized = identifier.toLowerCase();
      if (normalized !== "chen" && normalized !== "yoni") {
        return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
      }
      const admin = createAdminSupabaseClient();
      const targetUsername = normalized === "chen" ? "Chen" : "Yoni";
      const { data: profile } = await admin
        .from("profiles")
        .select("id")
        .eq("username", targetUsername)
        .maybeSingle();

      if (!profile) {
        return NextResponse.json(
          { error: `Account '${targetUsername}' has not been provisioned yet.` },
          { status: 401 }
        );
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
      .select("username, must_change_password")
      .eq("id", data.user.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      username: profile?.username ?? "Learner",
      mustChangePassword: Boolean(profile?.must_change_password),
    });
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
