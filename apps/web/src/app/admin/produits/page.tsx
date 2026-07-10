"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { mockProducts, mockCategories, fmtMRU, type Category, type Product } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { createProduct, listCategories, listProducts } from "@/lib/api-client";

export default function ProduitsPage() {
  const [modal, setModal] = useState(false);
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [categories, setCategories] = useState<Category[]>(mockCategories);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [error, setError] = useState<string | undefined>();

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

  async function reloadProducts() {
    const [apiProducts, apiCategories] = await Promise.all([listProducts(), listCategories()]);
    if (apiProducts) {
      setProducts(apiProducts);
      setCategories(apiCategories ?? categories);
      setSource("api");
    }
  }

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
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <FormModal
        open={modal}
        onClose={() => setModal(false)}
        title="Nouveau produit"
        submitLabel="Créer"
        onSubmit={(data) => {
          void (async () => {
            try {
              setError(undefined);
              await createProduct({
                sku: String(data.get("sku") ?? ""),
                name: String(data.get("name") ?? ""),
                description: String(data.get("description") ?? ""),
                categoryId: String(data.get("categoryId") ?? "") || undefined,
                unitOfMeasure: String(data.get("unitOfMeasure") ?? "piece"),
                salePrice: Number(data.get("price") ?? 0),
                reorderPoint: Number(data.get("reorderPoint") ?? 0)
              });
              await reloadProducts();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Création produit impossible.");
            }
          })();
        }}
      >
        <Field label="Référence (SKU)" name="sku" required placeholder="FIL-H-2205" />
        <Field label="Désignation" name="name" required />
        <Field label="Description" name="description" />
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Catégorie</span>
          <select name="categoryId" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
            <option value="">Sans catégorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <Field label="Unité" name="unitOfMeasure" placeholder="piece" />
        <Field label="Prix de vente (MRU)" name="price" type="number" />
        <Field label="Seuil de réapprovisionnement" name="reorderPoint" type="number" />
      </FormModal>
    </>
  );
}
