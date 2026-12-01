import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/auth-user";
import { isServerSupabaseConfigured } from "@/lib/supabase/server";

export default async function HomePage() {
  if (!isServerSupabaseConfigured()) {
    redirect("/setup-required");
  }
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  redirect("/dashboard");
}
