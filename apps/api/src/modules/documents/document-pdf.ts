import type { Response } from "express";
import PDFDocument from "pdfkit";
import { documentStatusLabel } from "@supplyflow/shared";
import { prisma } from "../../db/prisma.js";

/**
 * Server-side PDF generation for MATOS trade documents (Devis / Facture / Bon de
 * livraison). Uses PDFKit — pure JS, no headless browser — so generation is
 * deterministic, offline, and testable. Generation is a pure read: it never
 * mutates document/stock/workflow state.
 */

export type DocumentKind = "quotation" | "invoice" | "delivery_note";

const KIND_META: Record<DocumentKind, { title: string; filePrefix: string; showPrices: boolean }> = {
  quotation: { title: "DEVIS", filePrefix: "Devis", showPrices: true },
  invoice: { title: "FACTURE", filePrefix: "Facture", showPrices: true },
  delivery_note: { title: "BON DE LIVRAISON", filePrefix: "Bon-de-livraison", showPrices: false }
};

export interface CompanyProfile {
  name: string;
  legalName?: string;
  nif?: string;
  addressLines: string[];
  phones: string[];
  email?: string;
  website?: string;
  bank: { bankName?: string; accountHolder?: string; accountNumber?: string };
  currency: string;
}

export interface RenderableLine {
  description: string;
  quantity: unknown;
  unitPrice?: unknown;
  lineTotal?: unknown;
}

export interface RenderableDocument {
  kind: DocumentKind;
  number: string | null | undefined;
  date: unknown;
  dueDate?: unknown;
  status: string;
  currency: string;
  customer: { name?: string; email?: string | null; phone?: string | null; address?: unknown } | null;
  items: RenderableLine[];
  totals?: { subtotal?: unknown; discount?: unknown; tax?: unknown; total?: unknown; paid?: unknown; balance?: unknown };
  notes?: string | null;
}

function toNumber(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function formatAmount(value: unknown, currency: string): string {
  return `${toNumber(value).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ${currency}`;
}

function formatQuantity(value: unknown): string {
  return toNumber(value).toLocaleString("fr-FR", { maximumFractionDigits: 3 });
}

function formatDate(value: unknown): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Best-effort human address from a JSON address blob without leaking raw keys. */
function addressToLines(address: unknown): string[] {
  if (!address || typeof address !== "object") return [];
  const a = address as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
  const line1 = str(a.addressLine1) || str(a.line1) || str(a.street) || str(a.address);
  const cityLine = [str(a.city), str(a.country)].filter(Boolean).join(", ");
  return [line1, cityLine].filter(Boolean);
}

export async function loadCompanyProfile(tenantId: string): Promise<CompanyProfile> {
  const [setting, tenant] = await Promise.all([
    prisma.companySetting.findFirst({ where: { tenantId, key: "company_profile", deletedAt: null } }),
    prisma.tenant.findFirst({ where: { id: tenantId } })
  ]);

  const value = (setting?.value ?? {}) as Record<string, unknown>;
  const legal = (value.legal ?? {}) as Record<string, unknown>;
  const contact = (value.contact ?? {}) as Record<string, unknown>;
  const bank = (value.bank ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

  const addressLines = [
    str(contact.addressLine1),
    str(contact.addressLine2),
    [str(contact.city), str(contact.country)].filter(Boolean).join(", ") || undefined
  ].filter((line): line is string => Boolean(line));

  return {
    name: str(value.name) ?? str(legal.tradeName) ?? tenant?.name ?? "MATOS",
    legalName: str(legal.legalName),
    nif: str(legal.nif) ?? str(legal.taxIdentifier),
    addressLines,
    phones: Array.isArray(contact.phones) ? (contact.phones.filter((p) => typeof p === "string") as string[]) : [],
    email: str(contact.email),
    website: str(contact.website),
    bank: {
      bankName: str(bank.bankName),
      accountHolder: str(bank.accountHolder),
      accountNumber: str(bank.accountNumber)
    },
    currency: tenant?.defaultCurrency ?? "MRU"
  };
}

export function documentPdfFilename(kind: DocumentKind, documentNumber: string | null | undefined): string {
  const prefix = KIND_META[kind].filePrefix;
  const safeNumber = (documentNumber ?? "sans-numero").replace(/[^A-Za-z0-9_.-]+/g, "-");
  return `${prefix}-${safeNumber}.pdf`;
}

/** Write a generated PDF buffer to an Express response with download headers. */
export function sendDocumentPdf(res: Response, buffer: Buffer, filename: string): void {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", String(buffer.length));
  res.send(buffer);
}

/** Load company identity, render the PDF, and derive its filename. Pure read. */
export async function buildDocumentPdf(
  doc: RenderableDocument,
  tenantId: string
): Promise<{ buffer: Buffer; filename: string }> {
  const company = await loadCompanyProfile(tenantId);
  const buffer = await renderDocumentPdf(doc, company);
  return { buffer, filename: documentPdfFilename(doc.kind, doc.number) };
}

export function renderDocumentPdf(doc: RenderableDocument, company: CompanyProfile): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    try {
      const pdf = new PDFDocument({ size: "A4", margin: 48 });
      const chunks: Buffer[] = [];
      pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
      pdf.on("end", () => resolve(Buffer.concat(chunks)));
      pdf.on("error", reject);
      drawDocument(pdf, doc, company);
      pdf.end();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

function drawDocument(pdf: PDFKit.PDFDocument, doc: RenderableDocument, company: CompanyProfile) {
  const meta = KIND_META[doc.kind];
  const left = pdf.page.margins.left;
  const right = pdf.page.width - pdf.page.margins.right;
  const contentWidth = right - left;

  // ── Header: company identity (left) ──────────────────────────────────────
  pdf.font("Helvetica-Bold").fontSize(18).fillColor("#1f2937").text(company.name, left, 48);
  pdf.font("Helvetica").fontSize(9).fillColor("#4b5563");
  if (company.legalName) pdf.text(company.legalName);
  company.addressLines.forEach((line) => pdf.text(line));
  if (company.phones.length) pdf.text(`Tél : ${company.phones.join(" / ")}`);
  if (company.email) pdf.text(`E-mail : ${company.email}`);
  if (company.website) pdf.text(company.website);
  if (company.nif) pdf.text(`NIF : ${company.nif}`);

  // ── Header: document identity (right) ────────────────────────────────────
  pdf.font("Helvetica-Bold").fontSize(20).fillColor("#111827").text(meta.title, left, 48, {
    width: contentWidth,
    align: "right"
  });
  pdf.font("Helvetica").fontSize(10).fillColor("#374151");
  const metaLines = [
    `N° : ${doc.number ?? "—"}`,
    `Date : ${formatDate(doc.date)}`,
    ...(doc.dueDate ? [`Échéance : ${formatDate(doc.dueDate)}`] : []),
    `Statut : ${documentStatusLabel(doc.status)}`
  ];
  pdf.text(metaLines.join("\n"), left, 74, { width: contentWidth, align: "right" });

  // ── Separator ────────────────────────────────────────────────────────────
  let y = 150;
  pdf.moveTo(left, y).lineTo(right, y).strokeColor("#e5e7eb").lineWidth(1).stroke();
  y += 16;

  // ── Client block ─────────────────────────────────────────────────────────
  pdf.font("Helvetica-Bold").fontSize(10).fillColor("#6b7280").text("CLIENT", left, y);
  y = pdf.y + 2;
  pdf.font("Helvetica").fontSize(10).fillColor("#111827");
  pdf.text(doc.customer?.name?.trim() || "Client comptant", left, y);
  addressToLines(doc.customer?.address).forEach((line) => pdf.text(line));
  if (doc.customer?.phone) pdf.text(`Tél : ${doc.customer.phone}`);
  if (doc.customer?.email) pdf.text(`E-mail : ${doc.customer.email}`);

  // ── Items table ──────────────────────────────────────────────────────────
  y = pdf.y + 18;
  const showPrices = meta.showPrices;
  const cols = showPrices
    ? { desc: left, qty: right - 250, unit: right - 170, total: right - 90 }
    : { desc: left, qty: right - 90, unit: 0, total: 0 };

  pdf.font("Helvetica-Bold").fontSize(9).fillColor("#374151");
  pdf.text("DÉSIGNATION", cols.desc, y, { width: (showPrices ? cols.qty : cols.qty) - cols.desc - 8 });
  pdf.text("QTÉ", cols.qty, y, { width: 70, align: "right" });
  if (showPrices) {
    pdf.text("P.U.", cols.unit, y, { width: 70, align: "right" });
    pdf.text("TOTAL", cols.total, y, { width: 82, align: "right" });
  }
  y = pdf.y + 4;
  pdf.moveTo(left, y).lineTo(right, y).strokeColor("#d1d5db").lineWidth(1).stroke();
  y += 6;

  pdf.font("Helvetica").fontSize(9).fillColor("#111827");
  for (const item of doc.items) {
    if (y > pdf.page.height - 160) {
      pdf.addPage();
      y = pdf.page.margins.top;
    }
    const descWidth = (showPrices ? cols.qty : cols.qty) - cols.desc - 8;
    const descHeight = pdf.heightOfString(item.description || "—", { width: descWidth });
    pdf.text(item.description || "—", cols.desc, y, { width: descWidth });
    pdf.text(formatQuantity(item.quantity), cols.qty, y, { width: 70, align: "right" });
    if (showPrices) {
      pdf.text(formatAmount(item.unitPrice, doc.currency), cols.unit, y, { width: 70, align: "right" });
      pdf.text(formatAmount(item.lineTotal, doc.currency), cols.total, y, { width: 82, align: "right" });
    }
    y += Math.max(descHeight, 12) + 6;
  }

  pdf.moveTo(left, y).lineTo(right, y).strokeColor("#e5e7eb").lineWidth(1).stroke();
  y += 12;

  // ── Totals (Devis / Facture only) ────────────────────────────────────────
  if (showPrices && doc.totals) {
    const labelX = right - 250;
    const valueX = right - 90;
    const row = (label: string, value: unknown, bold = false) => {
      pdf.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 10).fillColor("#111827");
      pdf.text(label, labelX, y, { width: 150, align: "right" });
      pdf.text(formatAmount(value, doc.currency), valueX, y, { width: 82, align: "right" });
      y = pdf.y + 4;
    };
    row("Sous-total", doc.totals.subtotal);
    if (toNumber(doc.totals.discount) !== 0) row("Remise", doc.totals.discount);
    row("TVA", doc.totals.tax);
    row("Total TTC", doc.totals.total, true);
    if (doc.kind === "invoice") {
      row("Payé", doc.totals.paid ?? 0);
      row("Solde dû", doc.totals.balance ?? doc.totals.total);
    }
    y += 8;
  }

  // ── Bank / payment block (Facture only) ──────────────────────────────────
  if (doc.kind === "invoice" && (company.bank.bankName || company.bank.accountNumber)) {
    pdf.font("Helvetica-Bold").fontSize(10).fillColor("#6b7280").text("COORDONNÉES BANCAIRES", left, y);
    y = pdf.y + 2;
    pdf.font("Helvetica").fontSize(9).fillColor("#111827");
    if (company.bank.bankName) pdf.text(`Banque : ${company.bank.bankName}`);
    if (company.bank.accountHolder) pdf.text(`Titulaire : ${company.bank.accountHolder}`);
    if (company.bank.accountNumber) pdf.text(`Compte : ${company.bank.accountNumber}`);
    pdf.font("Helvetica-Oblique").fontSize(8).fillColor("#6b7280").text(
      'Le statut « Payée » correspond à une saisie manuelle, pas à un paiement traité en ligne.'
    );
    y = pdf.y + 10;
  }

  if (doc.notes?.trim()) {
    pdf.font("Helvetica-Bold").fontSize(9).fillColor("#6b7280").text("NOTES", left, y);
    pdf.font("Helvetica").fontSize(9).fillColor("#111827").text(doc.notes.trim(), { width: contentWidth });
    y = pdf.y + 10;
  }

  // ── Signature / cachet area ──────────────────────────────────────────────
  const signatureY = Math.min(Math.max(y + 20, pdf.page.height - 130), pdf.page.height - 90);
  const boxWidth = (contentWidth - 24) / 2;
  pdf.font("Helvetica").fontSize(9).fillColor("#6b7280");
  pdf.text("Signature et cachet — Émetteur", left, signatureY, { width: boxWidth });
  pdf.text("Signature — Client", left + boxWidth + 24, signatureY, { width: boxWidth });
  pdf
    .moveTo(left, signatureY + 40)
    .lineTo(left + boxWidth, signatureY + 40)
    .moveTo(left + boxWidth + 24, signatureY + 40)
    .lineTo(right, signatureY + 40)
    .strokeColor("#d1d5db")
    .lineWidth(1)
    .stroke();

  // ── Footer ───────────────────────────────────────────────────────────────
  pdf.font("Helvetica").fontSize(8).fillColor("#9ca3af").text(
    `${company.name}${company.nif ? ` · NIF ${company.nif}` : ""} · Document généré par SupplyFlow`,
    left,
    pdf.page.height - 60,
    { width: contentWidth, align: "center" }
  );
}

// ── Mappers: Prisma rows → RenderableDocument ───────────────────────────────

type AnyRow = Record<string, any>;

export function quotationToRenderable(q: AnyRow): RenderableDocument {
  return {
    kind: "quotation",
    number: q.quotationNumber,
    date: q.issueDate ?? q.createdAt,
    status: q.status,
    currency: q.currency ?? "MRU",
    customer: q.customer
      ? { name: q.customer.name, email: q.customer.email, phone: q.customer.phone, address: q.customer.billingAddress }
      : null,
    items: (q.items ?? []).map((it: AnyRow) => ({
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      lineTotal: it.lineTotal
    })),
    totals: {
      subtotal: q.subtotalAmount,
      discount: q.discountAmount,
      tax: q.taxAmount,
      total: q.totalAmount
    },
    notes: q.notes ?? null
  };
}

export function invoiceToRenderable(i: AnyRow): RenderableDocument {
  return {
    kind: "invoice",
    number: i.invoiceNumber,
    date: i.issueDate ?? i.createdAt,
    dueDate: i.dueDate,
    status: i.status,
    currency: i.currency ?? "MRU",
    customer: i.customer
      ? { name: i.customer.name, email: i.customer.email, phone: i.customer.phone, address: i.customer.billingAddress }
      : null,
    items: (i.items ?? []).map((it: AnyRow) => ({
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      lineTotal: it.lineTotal
    })),
    totals: {
      subtotal: i.subtotalAmount,
      discount: i.discountAmount,
      tax: i.taxAmount,
      total: i.totalAmount,
      paid: i.paidAmount,
      balance: i.balanceDue
    },
    notes: i.notes ?? null
  };
}

export function deliveryNoteToRenderable(bl: AnyRow): RenderableDocument {
  return {
    kind: "delivery_note",
    number: bl.deliveryNumber,
    date: bl.deliveryDate ?? bl.createdAt,
    status: bl.status,
    currency: bl.currency ?? "MRU",
    customer: bl.customer
      ? { name: bl.customer.name, email: bl.customer.email, phone: bl.customer.phone, address: bl.deliveryAddress ?? bl.customer.billingAddress }
      : null,
    items: (bl.items ?? []).map((it: AnyRow) => ({
      description: it.description,
      quantity: it.quantity
    })),
    notes: bl.notes ?? null
  };
}
