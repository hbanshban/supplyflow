"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Boxes, Users, Factory, FileText, Receipt, Truck, Loader2 } from "lucide-react";
import { fmtDate, type StockMovement, type TradeDocument } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { getDashboardMetrics, type DashboardMetrics } from "@/lib/api-client";

const DOC_HREF: Record<string, string> = {
  devis: "/admin/devis",
  facture: "/admin/factures",
  bon_livraison: "/admin/bons-livraison",
  bon_commande: "/admin/bons-commande"
};

function docLabel(type: string): string {
  return type === "devis"
    ? "Devis"
    : type === "facture"
      ? "Facture"
      : type === "bon_livraison"
        ? "Bon de livraison"
        : "Document";
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void getDashboardMetrics().then((m) => {
      if (!cancelled) {
        setMetrics(m);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={metrics ? "Indicateurs en temps réel (base de données)" : "Vue d'ensemble"}
      />

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Chargement des indicateurs…
        </div>
      ) : !metrics ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          API SupplyFlow injoignable. Démarrez l&apos;API et la base locale, puis reconnectez-vous
          pour afficher les indicateurs réels.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Produits" value={String(metrics.totalProducts)} icon={<Package className="h-5 w-5" />} />
            <StatCard label="Stock bas" value={String(metrics.lowStock)} tone={metrics.lowStock ? "warning" : "success"} hint="produits sous le seuil" icon={<Boxes className="h-5 w-5" />} />
            <StatCard label="Clients" value={String(metrics.customers)} icon={<Users className="h-5 w-5" />} />
            <StatCard label="Fournisseurs" value={String(metrics.suppliers)} icon={<Factory className="h-5 w-5" />} />
            <StatCard label="Devis en cours" value={String(metrics.openDevis)} hint="brouillons + envoyés" icon={<FileText className="h-5 w-5" />} />
            <StatCard label="Factures impayées" value={String(metrics.unpaidInvoices)} tone={metrics.unpaidInvoices ? "warning" : "success"} icon={<Receipt className="h-5 w-5" />} />
            <StatCard label="BL en attente" value={String(metrics.pendingDeliveryNotes)} hint="non encore livrés" icon={<Truck className="h-5 w-5" />} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-gray-200 bg-white">
              <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
                <h2 className="font-semibold">Documents récents</h2>
                <Link href="/admin/devis" className="text-sm font-medium text-primary hover:underline">Voir les devis</Link>
              </header>
              {metrics.recentDocuments.length === 0 ? (
                <div className="p-5"><EmptyState title="Aucun document" hint="Créez un devis pour démarrer." /></div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {metrics.recentDocuments.map((d: TradeDocument) => (
                    <li key={`${d.type}-${d.id}`} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <Link href={`/admin/documents/${d.id}`} className="font-medium hover:text-primary">{d.number}</Link>
                        <p className="truncate text-sm text-gray-500">
                          <Link href={DOC_HREF[d.type] ?? "#"} className="hover:underline">{docLabel(d.type)}</Link> — {d.partnerName}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-sm text-gray-500 sm:block">{fmtDate(d.date)}</span>
                        <StatusBadge status={d.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-gray-200 bg-white">
              <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
                <h2 className="font-semibold">Mouvements de stock récents</h2>
                <Link href="/admin/stock" className="text-sm font-medium text-primary hover:underline">Voir le stock</Link>
              </header>
              {metrics.recentMovements.length === 0 ? (
                <div className="p-5"><EmptyState title="Aucun mouvement" hint="Enregistrez un ajustement de stock." /></div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {metrics.recentMovements.map((m: StockMovement) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{m.productName}</p>
                        <p className="text-sm text-gray-500">{fmtDate(m.date)} — {m.reason}</p>
                      </div>
                      <span className={m.qty > 0 ? "font-semibold text-green-700" : "font-semibold text-gray-700"}>
                        {m.qty > 0 ? `+${m.qty}` : m.qty}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
