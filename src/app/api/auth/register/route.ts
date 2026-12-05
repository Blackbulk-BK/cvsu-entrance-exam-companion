import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const RegisterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(30, "Name must be 30 characters or fewer.")
    .regex(/^[a-zA-Z0-9 _-]+$/, "Use letters, numbers, spaces, - or _ only."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(72),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    const { name, password } = parsed.data;
    const admin = createAdminSupabaseClient();

    // Prevent collisions with existing profiles or requests
    const [{ data: existingProfile }, { data: existingRequest }] = await Promise.all([
      admin.from("profiles").select("id").ilike("username", name).maybeSingle(),
      admin.from("account_requests").select("id, status").ilike("requested_name", name).maybeSingle(),
    ]);

    if (existingProfile) {
      return NextResponse.json({ error: "That name is already registered." }, { status: 409 });
    }
    if (existingRequest) {
      return NextResponse.json(
        {
          error:
            existingRequest.status === "pending"
              ? "An account request with that name is already pending Blackbulk's approval."
              : "That name cannot be used.",
        },
        { status: 409 }
      );
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "") || "student";
    const email = `${slug}.${Date.now()}@cvsu-reviewer.local`;

    // Create banned user so they cannot authenticate until Blackbulk approves
    const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      ban_duration: "876000h",
      user_metadata: {
        username: name,
        display_name: name,
        role: "student",
        approval_status: "pending",
      },
    });

    if (authErr || !createdAuth.user) {
      return NextResponse.json({ error: "Could not register account request." }, { status: 500 });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 32).toString("hex");

    const { error: reqErr } = await admin.from("account_requests").insert({
      requested_name: name,
      password_hash: `${salt}:${hash}`,
      status: "pending",
      auth_user_id: createdAuth.user.id,
    });

    if (reqErr) {
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json({ error: "Could not submit account request." }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message:
        "Account request created! Blackbulk has been notified to approve your account before you can sign in.",
    });
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
