"use client";

import { Printer } from "lucide-react";

/** Prints the current page — with the doc-print-area CSS this yields a clean PDF via the browser. */
export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
    >
      <Printer className="h-4 w-4" aria-hidden />
      Imprimer / PDF
    </button>
  );
}
