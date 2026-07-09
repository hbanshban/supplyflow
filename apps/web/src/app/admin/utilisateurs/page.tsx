"use client";

import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import {
  mockUsers,
  fmtDate,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type AppUser,
  type RoleKey,
} from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";

const columns: Column<AppUser>[] = [
  { key: "name", header: "Utilisateur", render: (u) => (
      <div>
        <p className="font-medium">{u.name}</p>
        <p className="text-xs text-gray-500">{u.email}</p>
      </div>
    ) },
  { key: "role", header: "Rôle", render: (u) => (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <ShieldCheck className="h-4 w-4 text-gray-400" aria-hidden />
        {ROLE_LABELS[u.role]}
      </span>
    ) },
  { key: "active", header: "Statut", render: (u) => <StatusBadge status={u.active ? "actif" : "inactif"} /> },
  { key: "lastLogin", header: "Dernière connexion", render: (u) => (u.lastLogin ? fmtDate(u.lastLogin) : "—") },
];

export default function UtilisateursPage() {
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHeader
        title="Utilisateurs & rôles"
        subtitle="5 rôles prédéfinis — les permissions sont vérifiées côté serveur une fois l'API en place"
        actions={
          <RoleGuard permission="users.manage">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouvel utilisateur
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={mockUsers} searchKeys={["name", "email"]} emptyTitle="Aucun utilisateur" />

      <h2 className="mt-10 mb-4 text-lg font-semibold">Matrice des rôles</h2>
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Rôle</th>
              <th className="px-4 py-3 font-semibold">Permissions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(Object.keys(ROLE_PERMISSIONS) as RoleKey[]).map((role) => (
              <tr key={role}>
                <td className="px-4 py-3 font-medium whitespace-nowrap">{ROLE_LABELS[role]}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {ROLE_PERMISSIONS[role].map((p) => (
                      <span key={p} className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">{p}</span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <FormModal open={modal} onClose={() => setModal(false)} title="Nouvel utilisateur" submitLabel="Créer (démo)">
        <Field label="Nom complet" name="name" required />
        <Field label="E-mail" name="email" type="email" required />
        <Field label="Rôle" name="role" placeholder="commercial" />
      </FormModal>
    </>
  );
}
