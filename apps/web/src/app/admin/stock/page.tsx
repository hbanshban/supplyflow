"use client";

import { useEffect, useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { mockStockMovements, mockProducts, type StockMovement } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StatCard } from "@/components/ui/StatCard";
import { fmtDate } from "@supplyflow/shared";
import { listStockMovements, listStockSummary, type StockSummaryRow } from "@/lib/api-client";

const columns: Column<StockMovement>[] = [
  { key: "date", header: "Date", render: (m) => fmtDate(m.date) },
  { key: "type", header: "Type", render: (m) => <StatusBadge status={m.type} /> },
  { key: "productName", header: "Produit", render: (m) => (
      <div>
        <p className="font-medium">{m.productName}</p>
        <p className="font-mono text-xs text-gray-500">{m.productSku}</p>
      </div>
    ) },
  { key: "qty", header: "Qté", className: "text-right", render: (m) => (
      <span className={m.qty > 0 ? "font-semibold text-green-700" : "font-semibold text-gray-700"}>{m.qty > 0 ? `+${m.qty}` : m.qty}</span>
    ) },
  { key: "reason", header: "Motif" },
  { key: "ref", header: "Référence doc.", render: (m) => <span className="font-mono text-xs">{m.ref ?? "—"}</span> },
];

export default function StockPage() {
  const [modal, setModal] = useState(false);
  const [movements, setMovements] = useState<StockMovement[]>(mockStockMovements);
  const [summary, setSummary] = useState<StockSummaryRow[] | undefined>();
  const low = summary ? summary.filter((p) => p.lowStock) : mockProducts.filter((p) => p.stockQty <= p.minStock);

  useEffect(() => {
    let cancelled = false;

    async function loadStock() {
      const [apiMovements, apiSummary] = await Promise.all([listStockMovements(), listStockSummary()]);
      if (cancelled) return;
      if (apiMovements) setMovements(apiMovements);
      if (apiSummary) setSummary(apiSummary);
    }

    void loadStock();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle="Journal des mouvements — le niveau de stock est toujours dérivé des mouvements"
        actions={
          <RoleGuard permission="stock.adjust">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <ArrowDownUp className="h-4 w-4" aria-hidden /> Nouvel ajustement
            </button>
          </RoleGuard>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Références en stock" value={String(summary?.length ?? mockProducts.length)} />
        <StatCard label="Sous le seuil" value={String(low.length)} tone={low.length ? "warning" : "success"} hint={low.map((p) => p.sku).join(", ") || "aucune"} />
        <StatCard label="Mouvements" value={String(movements.length)} />
      </div>
      <DataTable columns={columns} rows={movements} searchKeys={["productName", "productSku", "reason"]} emptyTitle="Aucun mouvement" />
      <FormModal open={modal} onClose={() => setModal(false)} title="Ajustement de stock" submitLabel="Enregistrer (démo)">
        <Field label="Référence produit" name="sku" required placeholder="FIL-H-2205" />
        <Field label="Quantité (+/-)" name="qty" type="number" required />
        <Field label="Motif (obligatoire pour un ajustement)" name="reason" required />
      </FormModal>
    </>
  );
}
