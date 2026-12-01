#!/usr/bin/env node
/**
 * Secure Server-Side Account Provisioning for Chen and Yoni.
 *
 * Requirements:
 * - NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * Optional:
 * - CHEN_EMAIL / CHEN_INITIAL_PASSWORD
 * - YONI_EMAIL / YONI_INITIAL_PASSWORD
 *
 * Never commits passwords to source control. If initial passwords are not supplied
 * via environment variables, cryptographically random one-time passwords are generated
 * and printed once to stdout for secure handover.
 */

import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function generateStrongPassword() {
  return crypto.randomBytes(16).toString("base64url") + "!9Cv";
}

const ACCOUNTS = [
  {
    username: "Chen",
    displayName: "Chen",
    email: process.env.CHEN_EMAIL || "chen@cvsu-companion.local",
    password: process.env.CHEN_INITIAL_PASSWORD || generateStrongPassword(),
    avatarColor: "#14532d",
  },
  {
    username: "Yoni",
    displayName: "Yoni",
    email: process.env.YONI_EMAIL || "yoni@cvsu-companion.local",
    password: process.env.YONI_INITIAL_PASSWORD || generateStrongPassword(),
    avatarColor: "#2d6a4f",
  },
];

async function provision() {
  const { data: existingList, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error("Failed to list users:", listError.message);
    process.exit(1);
  }

  for (const acct of ACCOUNTS) {
    const existing = existingList.users.find(
      (u) => u.email?.toLowerCase() === acct.email.toLowerCase() || u.user_metadata?.username === acct.username
    );

    let userId;
    if (existing) {
      userId = existing.id;
      console.log(`[EXISTS] ${acct.username} (${acct.email}) already provisioned (id=${userId}).`);
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: acct.email,
        password: acct.password,
        email_confirm: true,
        user_metadata: {
          username: acct.username,
          display_name: acct.displayName,
          must_change_password: true,
        },
      });
      if (error) {
        console.error(`[ERROR] Creating ${acct.username}:`, error.message);
        process.exit(1);
      }
      userId = data.user.id;
      console.log(`[CREATED] ${acct.username} | email=${acct.email} | temporary_password=${acct.password}`);
    }

    const { error: profileErr } = await supabase.from("profiles").upsert(
      {
        id: userId,
        username: acct.username,
        display_name: acct.displayName,
        avatar_color: acct.avatarColor,
        must_change_password: existing ? undefined : true,
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      console.error(`[ERROR] Upserting profile for ${acct.username}:`, profileErr.message);
      process.exit(1);
    }

    await supabase.from("user_preferences").upsert(
      {
        user_id: userId,
        timezone: "Asia/Manila",
        cycle_start_date: "2026-12-05",
        cycle_end_date: "2027-01-04",
      },
      { onConflict: "user_id" }
    );
  }

  console.log("Provisioning complete. Both users should change their temporary password upon first login.");
}

provision().catch((err) => {
  console.error("Unexpected provisioning error:", err);
  process.exit(1);
});
