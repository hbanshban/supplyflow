"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { mockSuppliers, type Supplier } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";

const columns: Column<Supplier>[] = [
  { key: "code", header: "Code", render: (s) => <span className="font-mono text-xs">{s.code}</span> },
  { key: "name", header: "Fournisseur", render: (s) => <span className="font-medium">{s.name}</span> },
  { key: "country", header: "Pays" },
  { key: "contactName", header: "Contact" },
  { key: "phone", header: "Téléphone" },
  { key: "paymentTerms", header: "Conditions", render: (s) => s.paymentTerms ?? "—" },
];

export default function FournisseursPage() {
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHeader
        title="Fournisseurs"
        subtitle="Réseau d'approvisionnement (données de démonstration)"
        actions={
          <RoleGuard permission="suppliers.write">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau fournisseur
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={mockSuppliers} searchKeys={["name", "country", "contactName"]} emptyTitle="Aucun fournisseur" />
      <FormModal open={modal} onClose={() => setModal(false)} title="Nouveau fournisseur" submitLabel="Créer (démo)">
        <Field label="Raison sociale" name="name" required />
        <Field label="Pays" name="country" required />
        <Field label="Contact" name="contact" />
        <Field label="Téléphone" name="phone" type="tel" />
      </FormModal>
    </>
  );
}
