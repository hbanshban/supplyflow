"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { mockCategories, mockProducts, type Category } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";

const columns: Column<Category>[] = [
  { key: "name", header: "Catégorie", render: (c) => <span className="font-medium">{c.name}</span> },
  { key: "slug", header: "Slug", render: (c) => <span className="font-mono text-xs">{c.slug}</span> },
  { key: "description", header: "Description" },
  { key: "count", header: "Produits", className: "text-right", render: (c) => String(mockProducts.filter((p) => p.categoryId === c.id).length) },
];

export default function CategoriesPage() {
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHeader
        title="Catégories"
        subtitle="Arborescence du catalogue"
        actions={
          <RoleGuard permission="products.write">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouvelle catégorie
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={mockCategories} searchKeys={["name", "description"]} emptyTitle="Aucune catégorie" />
      <FormModal open={modal} onClose={() => setModal(false)} title="Nouvelle catégorie" submitLabel="Créer (démo)">
        <Field label="Nom" name="name" required />
        <Field label="Description" name="description" />
      </FormModal>
    </>
  );
}
