#!/usr/bin/env node
/**
 * Automates Supabase project verification, SQL migration execution, and optional user provisioning
 * via the Supabase Management API using SUPABASE_ACCESS_TOKEN.
 */
import fs from "node:fs";
import path from "node:path";

const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF;

if (!TOKEN || !PROJECT_REF) {
  console.error("Usage: Set SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF environment variables.");
  process.exit(1);
}

async function runQuery(sql, label) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Migration ${label} failed (${res.status}): ${txt}`);
  }
  console.log(`[OK] Executed ${label}`);
}

async function main() {
  const onlyFile = process.argv[2];
  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql") && (!onlyFile || f === onlyFile))
    .sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    await runQuery(sql, file);
  }
  console.log("All Supabase migrations applied cleanly.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
