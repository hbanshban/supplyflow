import type { RoleKey } from "./types";

/** Permission codes — must stay in sync with docs/codex/API_DESIGN.md. */
export const PERMISSIONS = [
  "dashboard.view",
  "products.read",
  "products.write",
  "stock.read",
  "stock.adjust",
  "customers.read",
  "customers.write",
  "suppliers.read",
  "suppliers.write",
  "quotes.read",
  "quotes.write",
  "quotes.send",
  "invoices.read",
  "invoices.issue",
  "invoices.payments",
  "delivery_notes.read",
  "delivery_notes.write",
  "purchase_orders.read",
  "purchase_orders.write",
  "rentals.read",
  "rentals.manage",
  "users.manage",
  "settings.manage",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL = [...PERMISSIONS] as Permission[];

/**
 * Seed role → permission mapping (MATOS defaults, editable per tenant later).
 * Mirrors the role matrix in docs/claude/MATOS_FUNCTIONAL_SPEC.md §2.
 */
export const ROLE_PERMISSIONS: Record<RoleKey, Permission[]> = {
  super_admin: ALL,
  manager: ALL.filter((p) => !["users.manage", "settings.manage"].includes(p)),
  comptable: [
    "dashboard.view",
    "products.read",
    "stock.read",
    "customers.read",
    "suppliers.read",
    "quotes.read",
    "invoices.read",
    "invoices.issue",
    "invoices.payments",
    "delivery_notes.read",
    "purchase_orders.read",
    "rentals.read",
  ],
  magasin: [
    "dashboard.view",
    "products.read",
    "products.write",
    "stock.read",
    "stock.adjust",
    "customers.read",
    "suppliers.read",
    "quotes.read",
    "delivery_notes.read",
    "delivery_notes.write",
    "purchase_orders.read",
    "purchase_orders.write",
    "rentals.read",
  ],
  commercial: [
    "dashboard.view",
    "products.read",
    "stock.read",
    "customers.read",
    "customers.write",
    "quotes.read",
    "quotes.write",
    "quotes.send",
    "invoices.read",
    "delivery_notes.read",
    "rentals.read",
    "rentals.manage",
  ],
};

export const ROLE_LABELS: Record<RoleKey, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  comptable: "Comptable",
  magasin: "Responsable Magasin",
  commercial: "Agent commercial",
};

export function roleHas(role: RoleKey, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
