"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import {
  documentTotalMru,
  fmtDate,
  fmtMRU,
  mockDocuments,
  type DocumentType,
  type TradeDocument,
} from "@supplyflow/shared";
import type { Permission } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listQuotations } from "@/lib/api-client";

const CONFIG: Record<DocumentType, { title: string; subtitle: string; partner: string; writePermission: Permission }> = {
  devis: { title: "Devis", subtitle: "Créez, envoyez et convertissez vos devis", partner: "Client", writePermission: "quotes.write" },
  facture: { title: "Factures", subtitle: "Factures et suivi des paiements", partner: "Client", writePermission: "invoices.issue" },
  bon_livraison: { title: "Bons de livraison", subtitle: "Livraisons — la confirmation décrémente le stock", partner: "Client", writePermission: "delivery_notes.write" },
  bon_commande: { title: "Bons de commande", subtitle: "Commandes fournisseurs — la réception alimente le stock", partner: "Fournisseur", writePermission: "purchase_orders.write" },
};

export function DocumentListPage({ type }: { type: DocumentType }) {
  const cfg = CONFIG[type];
  const [apiQuotations, setApiQuotations] = useState<TradeDocument[] | undefined>();
  const [source, setSource] = useState<"api" | "demo">("demo");
  const rows = type === "devis" && apiQuotations ? apiQuotations : mockDocuments.filter((d) => d.type === type);
  const showTotal = type !== "bon_livraison";

  useEffect(() => {
    let cancelled = false;

    async function loadQuotations() {
      if (type !== "devis") {
        return;
      }

      const data = await listQuotations();
      if (cancelled || !data) {
        return;
      }

      setApiQuotations(data);
      setSource("api");
    }

    void loadQuotations();

    return () => {
      cancelled = true;
    };
  }, [type]);

  const columns: Column<TradeDocument>[] = [
    { key: "number", header: "N°", render: (d) => (
        <Link href={`/admin/documents/${d.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">{d.number}</Link>
      ) },
    { key: "date", header: "Date", render: (d) => fmtDate(d.date) },
    { key: "partnerName", header: cfg.partner, render: (d) => <span className="font-medium">{d.partnerName}</span> },
    ...(showTotal
      ? [{ key: "total", header: "Total", className: "text-right", render: (d: TradeDocument) => <span className="font-semibold">{fmtMRU(documentTotalMru(d))}</span> } as Column<TradeDocument>]
      : []),
    { key: "status", header: "Statut", render: (d) => <StatusBadge status={d.status} /> },
  ];

  return (
    <>
      <PageHeader
        title={cfg.title}
        subtitle={`${cfg.subtitle} (${source === "api" && type === "devis" ? "API SupplyFlow" : "données de démonstration"})`}
        actions={
          <RoleGuard permission={cfg.writePermission}>
            <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau
            </button>
          </RoleGuard>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        searchKeys={["number", "partnerName"]}
        emptyTitle={`Aucun document`}
        actions={(d) => (
          <Link
            href={`/admin/documents/${d.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden /> Aperçu
          </Link>
        )}
      />
    </>
  );
}
