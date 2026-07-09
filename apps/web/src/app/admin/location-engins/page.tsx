"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { mockEquipment, type Equipment } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";

const columns: Column<Equipment>[] = [
  { key: "code", header: "Code", render: (e) => <span className="font-mono text-xs">{e.code}</span> },
  { key: "name", header: "Équipement", render: (e) => <span className="font-medium">{e.name}</span> },
  { key: "category", header: "Catégorie" },
  { key: "specs", header: "Caractéristiques" },
  { key: "status", header: "État", render: (e) => <StatusBadge status={e.status} /> },
  { key: "published", header: "Site", render: (e) => <StatusBadge status={e.published ? "actif" : "inactif"} /> },
];

export default function LocationEnginsPage() {
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHeader
        title="Engins & équipements"
        subtitle="Parc de location (données de démonstration)"
        actions={
          <RoleGuard permission="rentals.manage">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouvel équipement
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={mockEquipment} searchKeys={["name", "code", "category"]} emptyTitle="Aucun équipement" />
      <FormModal open={modal} onClose={() => setModal(false)} title="Nouvel équipement" submitLabel="Créer (démo)">
        <Field label="Désignation" name="name" required />
        <Field label="Catégorie" name="category" required />
        <Field label="Caractéristiques" name="specs" />
      </FormModal>
    </>
  );
}
