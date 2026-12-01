import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getProviderHealthSnapshots } from "@/lib/ai/providers";
import { DEFAULT_CYCLE_END, DEFAULT_CYCLE_START } from "@/lib/manila-time";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();

  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("cycle_start_date, cycle_end_date")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  return (
    <SettingsClient
      userId={ctx.userId}
      username={ctx.username}
      initialTargetProgram={ctx.targetProgram}
      initialShareProgress={ctx.shareProgressWithPartner}
      initialShareStreak={ctx.shareStreakWithPartner}
      initialShareHours={ctx.shareHoursWithPartner}
      initialCycleStart={prefs?.cycle_start_date ?? DEFAULT_CYCLE_START}
      initialCycleEnd={prefs?.cycle_end_date ?? DEFAULT_CYCLE_END}
      aiProviders={getProviderHealthSnapshots()}
    />
  );
}
