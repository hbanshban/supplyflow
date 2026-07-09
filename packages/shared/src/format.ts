/** Formatting helpers — French locale first (fr-FR grouping matches MRU usage). */

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
}

export function fmtMRU(n: number): string {
  return `${fmtNumber(n)} MRU`;
}

/** Legacy MRO display used on MATOS documents (factor from branding config). */
export function fmtLegacy(n: number, code: string, factor: number): string {
  return `${fmtNumber(n * factor)} ${code}`;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function fmtDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
