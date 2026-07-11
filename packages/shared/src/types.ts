/**
 * Core domain types for SupplyFlow.
 * Field names mirror docs/codex/DATABASE_SCHEMA.md concepts (camelCased);
 * IDs are strings so real UUIDs can replace mock ids without changes.
 */

export type ID = string;

// ---------- Tenant branding (templates/<tenant>/branding.json) ----------
export interface CompanyBranding {
  tenantSlug: string;
  companyName: string;
  legalName: string;
  tagline: string;
  logoPath: string;
  colors: {
    primary: string;
    primaryDark: string;
    secondary: string;
    accent: string;
    ink: string;
  };
  contact: {
    phones: string[];
    email: string;
    whatsapp: string;
    address: string;
    website: string;
  };
  legal: { nif?: string };
  bank?: { name: string; accountHolder: string; accountNumber: string };
  currency: {
    code: string;
    legacyDisplay?: { code: string; factor: number };
  };
  documents: {
    devisValidityDays: number;
    numberingPatterns: Record<string, string>;
  };
  locales: { default: string; enabled: string[]; planned: string[] };
}

// ---------- Catalog ----------
export interface Category {
  id: ID;
  name: string;
  slug: string;
  description?: string;
}

export type PriceVisibility = "public" | "sur_demande";

export interface Product {
  id: ID;
  sku: string;
  name: string;
  categoryId: ID;
  brand?: string;
  description: string;
  unit: string;
  priceMru?: number;
  priceVisibility: PriceVisibility;
  stockQty: number;
  minStock: number;
  published: boolean;
}

export type StockMovementType = "entree" | "sortie" | "ajustement";

export interface StockMovement {
  id: ID;
  date: string; // ISO
  productSku: string;
  productName: string;
  type: StockMovementType;
  qty: number; // signed
  reason: string;
  ref?: string;
}

// ---------- Partners ----------
export interface Customer {
  id: ID;
  code: string;
  name: string;
  type: "societe" | "particulier";
  nif?: string;
  phone: string;
  email?: string;
  city: string;
  assignedTo?: string;
  outstandingMru: number;
}

export interface Supplier {
  id: ID;
  code: string;
  name: string;
  country: string;
  contactName: string;
  phone: string;
  email?: string;
  paymentTerms?: string;
}

// ---------- Trade documents ----------
export type DocumentType = "devis" | "facture" | "bon_livraison" | "bon_commande";

export type DocumentStatus =
  | "brouillon"
  | "envoye"
  | "accepte"
  | "refuse"
  | "expire"
  | "partiellement_paye"
  | "paye"
  | "annule"
  | "livre"
  | "signe"
  | "recu"
  | "cloture"
  | "converti_facture"
  // Raw DB statuses passed through for invoices/BL (rendered by StatusBadge).
  | "draft"
  | "issued"
  | "paid"
  | "partial"
  | "unpaid"
  | "cancelled"
  | "ready"
  | "delivered";

export interface DocumentLine {
  item: number;
  description: string;
  reference: string;
  qty: number;
  unitPriceMru?: number; // absent on bon de livraison
}

export interface TradeDocument {
  id: ID;
  type: DocumentType;
  number: string;
  date: string; // ISO
  /** customer for devis/facture/BL — supplier for bon de commande */
  partnerId: ID;
  partnerName: string;
  partnerNif?: string;
  partnerAddress?: string;
  partnerPhone?: string;
  status: DocumentStatus;
  lines: DocumentLine[];
  validityDays?: number;
  orderRef?: string; // COMMANDE N°
  incoterms?: string;
  deliveryNote?: string; // DELAI
  notes?: string;
  paidMru?: number;
}

export function documentTotalMru(doc: TradeDocument): number {
  return doc.lines.reduce((sum, l) => sum + (l.unitPriceMru ?? 0) * l.qty, 0);
}

// ---------- Rental ----------
export type EquipmentStatus = "disponible" | "loue" | "maintenance";

export interface Equipment {
  id: ID;
  code: string;
  name: string;
  category: string;
  specs: string;
  dailyRateMru?: number;
  priceVisibility: PriceVisibility;
  status: EquipmentStatus;
  published: boolean;
}

export type BookingStatus = "demande" | "confirme" | "en_cours" | "retourne" | "facture" | "annule";

export interface Booking {
  id: ID;
  equipmentId: ID;
  equipmentName: string;
  customerName: string;
  from: string; // ISO date
  to: string; // ISO date
  siteLocation: string;
  status: BookingStatus;
}

// ---------- Users & roles ----------
export type RoleKey = "super_admin" | "manager" | "comptable" | "magasin" | "commercial";

export interface AppUser {
  id: ID;
  name: string;
  email: string;
  role: RoleKey;
  active: boolean;
  lastLogin?: string;
}

// ---------- Inquiries (website submissions) ----------
export interface Inquiry {
  id: ID;
  date: string;
  source: "site" | "whatsapp" | "telephone";
  kind: "contact" | "devis" | "reservation";
  subject: string;
  name: string;
  phone: string;
  status: "nouveau" | "en_cours" | "converti" | "clos";
}
