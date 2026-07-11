"use client";

import { useEffect, useState } from "react";
import { ArrowDownUp, Loader2 } from "lucide-react";
import { fmtDate, type StockMovement } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StatCard } from "@/components/ui/StatCard";
import { useToast } from "@/components/ui/Toast";
import {
  createStockAdjustment,
  listStockLocations,
  listStockMovements,
  listStockSummary,
  type StockLocationRow,
  type StockSummaryRow
} from "@/lib/api-client";

const movementColumns: Column<StockMovement>[] = [
  { key: "date", header: "Date", render: (m) => fmtDate(m.date) },
  { key: "type", header: "Type", render: (m) => <StatusBadge status={m.type} /> },
  {
    key: "productName",
    header: "Produit",
    render: (m) => (
      <div>
        <p className="font-medium">{m.productName}</p>
        <p className="font-mono text-xs text-gray-500">{m.productSku}</p>
      </div>
    )
  },
  {
    key: "qty",
    header: "Qté",
    className: "text-right",
    render: (m) => (
      <span className={m.qty > 0 ? "font-semibold text-green-700" : "font-semibold text-gray-700"}>
        {m.qty > 0 ? `+${m.qty}` : m.qty}
      </span>
    )
  },
  { key: "reason", header: "Motif" },
  { key: "ref", header: "Référence doc.", render: (m) => <span className="font-mono text-xs">{m.ref ?? "—"}</span> }
];

type SummaryTableRow = StockSummaryRow & { id: string };

const summaryColumns: Column<SummaryTableRow>[] = [
  { key: "sku", header: "Référence", render: (s) => <span className="font-mono text-xs">{s.sku}</span> },
  { key: "name", header: "Produit", render: (s) => <span className="font-medium">{s.name}</span> },
  { key: "categoryName", header: "Catégorie", render: (s) => s.categoryName ?? "—" },
  {
    key: "availableQuantity",
    header: "Disponible",
    className: "text-right",
    render: (s) => <span className={s.lowStock ? "font-semibold text-amber-600" : "font-semibold"}>{s.availableQuantity}</span>
  },
  { key: "reorderPoint", header: "Seuil", className: "text-right", render: (s) => s.reorderPoint },
  { key: "lowStock", header: "État", render: (s) => <StatusBadge status={s.lowStock ? "stock_bas" : "ok"} /> }
];

export default function StockPage() {
  const { toast, ToastHost } = useToast();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [summary, setSummary] = useState<StockSummaryRow[]>([]);
  const [locations, setLocations] = useState<StockLocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [modal, setModal] = useState(false);

  async function refresh() {
    const [apiMovements, apiSummary, apiLocations] = await Promise.all([
      listStockMovements(),
      listStockSummary(),
      listStockLocations()
    ]);
    setOffline(!apiSummary && !apiMovements);
    if (apiMovements) setMovements(apiMovements);
    if (apiSummary) setSummary(apiSummary);
    if (apiLocations) setLocations(apiLocations);
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  const low = summary.filter((s) => s.lowStock);

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle="Niveau de stock par produit — toujours dérivé des mouvements enregistrés"
        actions={
          <RoleGuard permission="stock.adjust">
            <button
              onClick={() => setModal(true)}
              disabled={loading || offline || locations.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-40"
            >
              <ArrowDownUp className="h-4 w-4" aria-hidden /> Nouvel ajustement
            </button>
          </RoleGuard>
        }
      />

      {offline && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          API SupplyFlow injoignable — démarrez l&apos;API et la base locale pour afficher le stock réel.
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Références suivies" value={String(summary.length)} />
        <StatCard label="Sous le seuil" value={String(low.length)} tone={low.length ? "warning" : "success"} hint={low.map((s) => s.sku).join(", ") || "aucune"} />
        <StatCard label="Mouvements récents" value={String(movements.length)} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Chargement du stock…
        </div>
      ) : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase">État du stock</h2>
            <DataTable columns={summaryColumns} rows={summary.map((s) => ({ ...s, id: s.productId }))} searchKeys={["name", "sku"]} emptyTitle="Aucun produit en stock" />
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase">Journal des mouvements</h2>
            <DataTable columns={movementColumns} rows={movements} searchKeys={["productName", "productSku", "reason"]} emptyTitle="Aucun mouvement" emptyHint="Enregistrez un ajustement pour créer le premier mouvement." />
          </section>
        </div>
      )}

      {modal && (
        <AdjustmentModal
          locations={locations}
          products={summary}
          onClose={() => setModal(false)}
          onDone={async (name) => {
            setModal(false);
            toast.success(`Ajustement enregistré pour ${name}.`);
            await refresh();
          }}
          onError={(msg) => toast.error(msg)}
        />
      )}
      <ToastHost />
    </>
  );
}

function AdjustmentModal({
  locations,
  products,
  onClose,
  onDone,
  onError
}: {
  locations: StockLocationRow[];
  products: StockSummaryRow[];
  onClose: () => void;
  onDone: (productName: string) => void | Promise<void>;
  onError: (message: string) => void;
}) {
  const [productId, setProductId] = useState("");
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [direction, setDirection] = useState<"adjustment_in" | "adjustment_out">("adjustment_in");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function submit() {
    setError(undefined);
    const qty = Number(quantity);
    if (!productId) return setError("Sélectionnez un produit.");
    if (!locationId) return setError("Sélectionnez un emplacement.");
    if (!Number.isFinite(qty) || qty <= 0) return setError("La quantité doit être un nombre positif.");
    if (!reason.trim()) return setError("Le motif est obligatoire pour un ajustement.");

    setSubmitting(true);
    try {
      await createStockAdjustment({ productId, locationId, direction, quantity: qty, reason: reason.trim() });
      const name = products.find((p) => p.productId === productId)?.name ?? "le produit";
      await onDone(name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Échec de l'enregistrement.";
      setError(msg);
      onError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Ajustement de stock">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold">Ajustement de stock</h2>
        </div>
        <div className="space-y-4 px-5 py-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Produit <span className="text-primary">*</span></span>
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              <option value="">— Choisir un produit —</option>
              {products.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.sku} — {p.name} (dispo {p.availableQuantity})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Emplacement <span className="text-primary">*</span></span>
            <select value={locationId} onChange={(e) => setLocationId(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.code} — {l.name}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Type</span>
              <select value={direction} onChange={(e) => setDirection(e.target.value as typeof direction)} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
                <option value="adjustment_in">Entrée (+)</option>
                <option value="adjustment_out">Sortie (−)</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Quantité <span className="text-primary">*</span></span>
              <input type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
            </label>
          </div>

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Motif <span className="text-primary">*</span></span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Inventaire, casse, correction…" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-200 px-5 py-4">
          <button onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50">Annuler</button>
          <button onClick={submit} disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-40">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Enregistrer l&apos;ajustement
          </button>
        </div>
      </div>
    </div>
  );
}
