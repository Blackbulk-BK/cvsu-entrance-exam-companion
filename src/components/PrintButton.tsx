"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs"
    >
      <Printer className="h-3.5 w-3.5" />
      <span>Print / Save PDF</span>
    </button>
  );
}
