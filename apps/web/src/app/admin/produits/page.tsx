"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { mockProducts, mockCategories, fmtMRU, type Category, type Product } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listCategories, listProducts } from "@/lib/api-client";

export default function ProduitsPage() {
  const [modal, setModal] = useState(false);
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [categories, setCategories] = useState<Category[]>(mockCategories);
  const [source, setSource] = useState<"api" | "demo">("demo");

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      const [apiProducts, apiCategories] = await Promise.all([listProducts(), listCategories()]);
      if (cancelled || !apiProducts) {
        return;
      }

      setProducts(apiProducts);
      setCategories(apiCategories ?? mockCategories);
      setSource("api");
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "—";
  const columns = useMemo<Column<Product>[]>(
    () => [
      { key: "sku", header: "Référence", render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
      { key: "name", header: "Produit", render: (p) => <span className="font-medium">{p.name}</span> },
      { key: "category", header: "Catégorie", render: (p) => categoryName(p.categoryId) },
      { key: "price", header: "Prix", className: "text-right", render: (p) => (p.priceVisibility === "public" && p.priceMru != null ? fmtMRU(p.priceMru) : "Sur demande") },
      { key: "stock", header: "Stock", className: "text-right", render: (p) => (
          <span className={p.stockQty <= p.minStock ? "font-semibold text-amber-600" : ""}>{p.stockQty} {p.unit}</span>
        ) },
      { key: "published", header: "Site", render: (p) => <StatusBadge status={p.published ? "actif" : "inactif"} /> },
    ],
    [categories],
  );

  return (
    <>
      <PageHeader
        title="Produits"
        subtitle={`${products.length} références (${source === "api" ? "API SupplyFlow" : "données de démonstration"})`}
        actions={
          <RoleGuard permission="products.write">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau produit
            </button>
          </RoleGuard>
        }
      />
      <DataTable
        columns={columns}
        rows={products}
        searchKeys={["name", "sku", "description"]}
        searchPlaceholder="Rechercher un produit ou une référence…"
        emptyTitle="Aucun produit"
      />
      <FormModal open={modal} onClose={() => setModal(false)} title="Nouveau produit" submitLabel="Créer (démo)">
        <Field label="Référence (SKU)" name="sku" required placeholder="FIL-H-2205" />
        <Field label="Désignation" name="name" required />
        <Field label="Prix de vente (MRU)" name="price" type="number" />
        <Field label="Stock initial" name="stock" type="number" />
        <p className="text-xs text-gray-500">Formulaire de démonstration — sera connecté à l&apos;API produits.</p>
      </FormModal>
    </>
  );
}
