/** DEMO DATA ONLY — fictional staff accounts, one per seed role. */
import type { AppUser } from "../types";

export const mockUsers: AppUser[] = [
  { id: "u-001", name: "Direction MATOS", email: "direction@matosets.com", role: "super_admin", active: true, lastLogin: "2026-07-08" },
  { id: "u-002", name: "Mariem Mint Sidi (démo)", email: "manager@matosets.com", role: "manager", active: true, lastLogin: "2026-07-08" },
  { id: "u-003", name: "Oumar Ba (démo)", email: "compta@matosets.com", role: "comptable", active: true, lastLogin: "2026-07-07" },
  { id: "u-004", name: "Sidi Ould Brahim (démo)", email: "magasin@matosets.com", role: "magasin", active: true, lastLogin: "2026-07-08" },
  { id: "u-005", name: "Aminata Sow (démo)", email: "ventes@matosets.com", role: "commercial", active: true, lastLogin: "2026-07-06" },
  { id: "u-006", name: "Cheikh Diallo (démo)", email: "ventes2@matosets.com", role: "commercial", active: false, lastLogin: "2026-05-30" },
];

/** Mock "current user" until real auth exists — used by RoleGuard placeholder. */
export const mockCurrentUser: AppUser = mockUsers[0];
