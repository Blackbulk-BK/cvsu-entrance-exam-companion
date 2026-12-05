import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  username: "Chen" | "Yoni";
  displayName: string;
  mustChangePassword: boolean;
  targetProgram: string;
  shareProgressWithPartner: boolean;
  shareStreakWithPartner: boolean;
  shareHoursWithPartner: boolean;
}

export const getAuthenticatedContext = cache(async (): Promise<AuthenticatedContext | null> => {
  if (!isServerSupabaseConfigured()) return null;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const username =
    profile?.username === "Yoni" || user.user_metadata?.username === "Yoni" ? "Yoni" : "Chen";

  return {
    userId: user.id,
    email: user.email ?? "",
    username,
    displayName: profile?.display_name ?? username,
    mustChangePassword: Boolean(profile?.must_change_password),
    targetProgram: profile?.target_program ?? "",
    shareProgressWithPartner: Boolean(profile?.share_progress_with_partner),
    shareStreakWithPartner: Boolean(profile?.share_streak_with_partner),
    shareHoursWithPartner: Boolean(profile?.share_hours_with_partner),
  };
});

export async function requireAuthenticatedContext(): Promise<AuthenticatedContext> {
  if (!isServerSupabaseConfigured()) {
    redirect("/setup-required");
  }
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.mustChangePassword) {
    redirect("/change-password");
  }
  return ctx;
}
