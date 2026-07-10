"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { listInquiries, type InquiryRow } from "@/lib/api-client";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const columns: Column<InquiryRow>[] = [
  { key: "createdAt", header: "Reçue le", render: (r) => fmt(r.createdAt) },
  { key: "name", header: "Demandeur", render: (r) => <span className="font-medium">{r.name}</span> },
  { key: "phone", header: "Téléphone" },
  { key: "email", header: "E-mail", render: (r) => r.email ?? "—" },
  { key: "products", header: "Type", render: (r) => r.products ?? "—" },
  { key: "message", header: "Message", render: (r) => <span className="line-clamp-2 max-w-md text-gray-600">{r.message ?? "—"}</span> }
];

export default function DemandesPage() {
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void listInquiries().then((data) => {
      if (cancelled) return;
      if (data) setRows(data);
      else setOffline(true);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Demandes de devis"
        subtitle="Demandes reçues depuis le site public"
      />
      {offline && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          API SupplyFlow injoignable — impossible de charger les demandes.
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Chargement des demandes…
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          searchKeys={["name", "phone", "message"]}
          emptyTitle="Aucune demande pour le moment"
          emptyHint="Les demandes envoyées depuis la page « Demande de devis » du site apparaîtront ici."
        />
      )}
    </>
  );
}
