import { NextResponse } from "next/server";
import { getProviderHealthSnapshots } from "@/lib/ai/providers";
import { isServerSupabaseConfigured } from "@/lib/supabase/server";
import { getManilaNowInfo } from "@/lib/manila-time";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isServerSupabaseConfigured(),
    manilaTime: getManilaNowInfo(),
    aiProviders: getProviderHealthSnapshots(),
  });
}
