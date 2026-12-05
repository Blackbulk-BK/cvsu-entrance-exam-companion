import React from "react";
import { AppShell } from "@/components/AppShell";
import { requireAuthenticatedContext } from "@/lib/auth-user";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthenticatedContext();
  return (
    <AppShell
      username={ctx.username}
      role={ctx.role}
      hasSeenOnboarding={ctx.hasSeenOnboarding}
    >
      {children}
    </AppShell>
  );
}
