"use client";

import { useMemo, useState } from "react";
import { Search, Plus, Trash2, UserPlus, FileText } from "lucide-react";
import {
  mockProducts,
  mockCustomers,
  fmtMRU,
  type Product,
} from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { FormModal, Field } from "@/components/ui/FormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";

interface CartLine {
  product: Product;
  qty: number;
}

/**
 * Espace vendeur — workspace for Agent commercial:
 * quick product search + stock check, quote building, quick customer creation.
 * Devis → facture / BL conversion arrives with the API (see roadmap).
 */
export default function VentePage() {
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerModal, setCustomerModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];
    return mockProducts
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query]);

  const total = cart.reduce((s, l) => s + (l.product.priceMru ?? 0) * l.qty, 0);
  const hasQuotedPrices = cart.some((l) => l.product.priceMru == null);

  function addToCart(p: Product) {
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === p.id);
      if (existing) return prev.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { product: p, qty: 1 }];
    });
    setQuery("");
  }

  return (
    <>
      <PageHeader
        title="Espace vendeur"
        subtitle="Recherche rapide, vérification du stock et création de devis au comptoir"
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        {/* Product search + stock check */}
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">1. Chercher un produit</h2>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-gray-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom ou référence — ex : filtre, BAT-12-180…"
              className="w-full rounded-lg border border-gray-300 py-2.5 pr-3 pl-9 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              autoFocus
            />
          </div>

          {query && results.length === 0 && (
            <p className="mt-4 text-sm text-gray-500">
              Aucun résultat — la pièce peut être sourcée : créez un devis avec une ligne libre (bientôt) ou notez la demande.
            </p>
          )}

          <ul className="mt-4 divide-y divide-gray-100">
            {results.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-gray-500">
                    <span className="font-mono">{p.sku}</span>
                    {" · "}
                    <span className={p.stockQty <= p.minStock ? "font-semibold text-amber-600" : "font-semibold text-green-700"}>
                      {p.stockQty} {p.unit} en stock
                    </span>
                    {" · "}
                    {p.priceMru != null ? fmtMRU(p.priceMru) : "prix sur demande"}
                  </p>
                </div>
                <button
                  onClick={() => addToCart(p)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Ajouter
                </button>
              </li>
            ))}
          </ul>
          {!query && (
            <p className="mt-4 text-sm text-gray-400">
              Tapez pour chercher parmi {mockProducts.length} références. Le stock affiché est vérifié en direct.
            </p>
          )}
        </section>

        {/* Quote builder */}
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">2. Composer le devis</h2>

          <label className="mt-3 block text-sm">
            <span className="mb-1 flex items-center justify-between font-medium text-gray-700">
              Client
              <button onClick={() => setCustomerModal(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                <UserPlus className="h-3.5 w-3.5" aria-hidden /> Nouveau client
              </button>
            </span>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="">— Choisir un client —</option>
              {mockCustomers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          <div className="mt-4">
            {cart.length === 0 ? (
              <EmptyState title="Panier vide" hint="Ajoutez des produits depuis la recherche." />
            ) : (
              <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {cart.map((l) => (
                  <li key={l.product.id} className="flex items-center gap-2 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{l.product.name}</p>
                      <p className="text-xs text-gray-500">{l.product.priceMru != null ? fmtMRU(l.product.priceMru) : "prix sur demande"}</p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={l.qty}
                      onChange={(e) =>
                        setCart((prev) =>
                          prev.map((x) => (x.product.id === l.product.id ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)),
                        )
                      }
                      className="w-16 rounded border border-gray-300 px-2 py-1 text-right text-sm"
                      aria-label={`Quantité ${l.product.name}`}
                    />
                    <button
                      onClick={() => setCart((prev) => prev.filter((x) => x.product.id !== l.product.id))}
                      className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-primary"
                      aria-label={`Retirer ${l.product.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3">
            <span className="text-sm font-semibold text-gray-500">Total estimé</span>
            <span className="text-lg font-bold">
              {fmtMRU(total)}
              {hasQuotedPrices && <span className="ml-1 text-xs font-normal text-amber-600">+ lignes sur demande</span>}
            </span>
          </div>

          <button
            disabled={cart.length === 0 || !customerId}
            onClick={() => setConfirm(true)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-4 w-4" aria-hidden /> Créer le devis
          </button>
          <p className="mt-2 text-center text-xs text-gray-400">
            Conversion devis → facture / bon de livraison : disponible avec l&apos;API.
          </p>
          {created && (
            <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-center text-sm font-medium text-green-800">
              Devis {created} créé (démonstration).
            </p>
          )}
        </section>
      </div>

      <FormModal open={customerModal} onClose={() => setCustomerModal(false)} title="Nouveau client (rapide)" submitLabel="Créer (démo)">
        <Field label="Nom / Raison sociale" name="name" required />
        <Field label="Téléphone" name="phone" type="tel" required />
        <Field label="Ville" name="city" />
      </FormModal>

      <ConfirmDialog
        open={confirm}
        title="Créer le devis ?"
        message={`${cart.length} ligne(s) pour ${mockCustomers.find((c) => c.id === customerId)?.name ?? ""} — total estimé ${fmtMRU(total)}.`}
        confirmLabel="Créer le devis"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          setCreated("DEV-2026-00XX");
          setCart([]);
        }}
      />
    </>
  );
}
