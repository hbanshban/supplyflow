import Link from "next/link";
import { Bot, FileText, Receipt, Boxes, Inbox } from "lucide-react";
import {
  documentTotalMru,
  fmtMRU,
  fmtDate,
  mockDocuments,
  mockInquiries,
  mockProducts,
  mockBookings,
} from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { showAiAssistantInAdmin } from "@/config/features";

export default function AdminDashboard() {
  const devis = mockDocuments.filter((d) => d.type === "devis");
  const factures = mockDocuments.filter((d) => d.type === "facture");
  const unpaid = factures.filter((f) => f.status !== "paye" && f.status !== "annule");
  const unpaidTotal = unpaid.reduce((s, f) => s + documentTotalMru(f) - (f.paidMru ?? 0), 0);
  const lowStock = mockProducts.filter((p) => p.stockQty <= p.minStock);
  const newInquiries = mockInquiries.filter((i) => i.status === "nouveau");
  const activeRentals = mockBookings.filter((b) => ["confirme", "en_cours"].includes(b.status));

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d'ensemble — données de démonstration" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Devis en cours" value={String(devis.filter((d) => ["brouillon", "envoye"].includes(d.status)).length)} hint="brouillons + envoyés" icon={<FileText className="h-5 w-5" />} />
        <StatCard label="Impayés" value={fmtMRU(unpaidTotal)} hint={`${unpaid.length} facture(s)`} icon={<Receipt className="h-5 w-5" />} tone="warning" />
        <StatCard label="Stock bas" value={String(lowStock.length)} hint="produits sous le seuil" icon={<Boxes className="h-5 w-5" />} tone={lowStock.length ? "warning" : "success"} />
        <StatCard label="Nouvelles demandes" value={String(newInquiries.length)} hint="depuis le site / WhatsApp" icon={<Inbox className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Optional add-on. Hidden by default so the classic application is what a client sees. */}
        {showAiAssistantInAdmin && (
          <section className="rounded-xl border border-gray-200 bg-white">
            <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <h2 className="font-semibold">Assistant IA commercial</h2>
              <Link href="/admin/assistant-ia" className="text-sm font-medium text-primary hover:underline">
                Ouvrir
              </Link>
            </header>
            <div className="px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-red-50 p-2 text-primary">
                  <Bot className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-medium">Demande client → brouillon de devis</p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">
                    Traitement local déterministe, sans appel IA externe. L&apos;assistant prépare
                    uniquement un brouillon : la validation humaine reste obligatoire.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Recent documents */}
        <section className="rounded-xl border border-gray-200 bg-white">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold">Documents récents</h2>
            <Link href="/admin/devis" className="text-sm font-medium text-primary hover:underline">Tous les devis</Link>
          </header>
          <ul className="divide-y divide-gray-100">
            {mockDocuments.slice(0, 6).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/documents/${d.id}`} className="font-medium hover:text-primary">{d.number}</Link>
                  <p className="truncate text-sm text-gray-500">{d.partnerName}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden text-sm text-gray-500 sm:block">{fmtDate(d.date)}</span>
                  <StatusBadge status={d.status} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Inquiries */}
        <section className="rounded-xl border border-gray-200 bg-white">
          <header className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold">Demandes entrantes</h2>
          </header>
          <ul className="divide-y divide-gray-100">
            {mockInquiries.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{i.subject}</p>
                  <p className="text-sm text-gray-500">{i.name} — {fmtDate(i.date)} — {i.source}</p>
                </div>
                <StatusBadge status={i.status} />
              </li>
            ))}
          </ul>
        </section>

        {/* Low stock */}
        <section className="rounded-xl border border-gray-200 bg-white">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold">Alertes stock</h2>
            <Link href="/admin/stock" className="text-sm font-medium text-primary hover:underline">Voir le stock</Link>
          </header>
          <ul className="divide-y divide-gray-100">
            {lowStock.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="font-mono text-xs text-gray-500">{p.sku}</p>
                </div>
                <p className="text-sm font-semibold text-amber-600">{p.stockQty} / seuil {p.minStock}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Rentals */}
        <section className="rounded-xl border border-gray-200 bg-white">
          <header className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold">Locations en cours & à venir</h2>
            <Link href="/admin/reservations" className="text-sm font-medium text-primary hover:underline">Réservations</Link>
          </header>
          <ul className="divide-y divide-gray-100">
            {activeRentals.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.equipmentName}</p>
                  <p className="text-sm text-gray-500">{b.customerName} — {fmtDate(b.from)} → {fmtDate(b.to)}</p>
                </div>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
