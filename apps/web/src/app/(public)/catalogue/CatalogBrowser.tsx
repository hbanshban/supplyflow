"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Package } from "lucide-react";
import { mockCategories, mockProducts, fmtMRU } from "@supplyflow/shared";
import { EmptyState } from "@/components/ui/EmptyState";

/**
 * Client-side catalog browser over mock data.
 * Later: replace the useMemo filter with GET /api/v1/products?search=&category=.
 */
export function CatalogBrowser({ initialCategory }: { initialCategory?: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(
    mockCategories.find((c) => c.slug === initialCategory)?.id ?? "",
  );

  const products = useMemo(() => {
    const q = query.toLowerCase().trim();
    return mockProducts
      .filter((p) => p.published)
      .filter((p) => !category || p.categoryId === category)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
  }, [query, category]);

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      {/* Category filter */}
      <aside>
        <h2 className="text-sm font-semibold text-gray-500 uppercase">Catégories</h2>
        <div className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          <CategoryButton active={category === ""} onClick={() => setCategory("")} label="Toutes" />
          {mockCategories.map((c) => (
            <CategoryButton key={c.id} active={category === c.id} onClick={() => setCategory(c.id)} label={c.name} />
          ))}
        </div>
      </aside>

      <div>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-gray-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une pièce, une référence…"
            className="w-full rounded-lg border border-gray-300 py-2.5 pr-3 pl-9 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        {products.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Aucun produit trouvé"
              hint="Nous pouvons sourcer des références absentes du catalogue — contactez-nous."
              action={
                <Link href="/devis" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
                  Demander cette pièce
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((p) => (
              <div key={p.id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between">
                  <Package className="h-6 w-6 text-gray-400" aria-hidden />
                  <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-600">{p.sku}</span>
                </div>
                <h3 className="mt-3 font-semibold">{p.name}</h3>
                <p className="mt-1 flex-1 text-sm text-gray-600">{p.description}</p>
                <p className="mt-3 font-semibold text-primary">
                  {p.priceVisibility === "public" && p.priceMru != null ? fmtMRU(p.priceMru) : "Prix sur demande"}
                </p>
                <Link
                  href={`/devis?produit=${encodeURIComponent(`${p.sku} — ${p.name}`)}`}
                  className="mt-3 rounded-lg border border-primary px-4 py-2 text-center text-sm font-semibold text-primary hover:bg-red-50"
                >
                  Demander un devis
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-left text-sm font-medium ${
        active ? "bg-primary text-white" : "text-gray-700 hover:bg-gray-100"
      }`}
    >
      {label}
    </button>
  );
}
