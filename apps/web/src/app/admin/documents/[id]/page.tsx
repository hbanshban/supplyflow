"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { mockDocuments, type TradeDocument } from "@supplyflow/shared";
import { DocumentPreview } from "@/components/documents/DocumentPreview";
import { DocumentActions } from "@/components/documents/DocumentActions";
import { PrintButton } from "@/components/documents/PrintButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getTradeDocument } from "@/lib/api-client";

const BACK: Record<string, string> = {
  devis: "/admin/devis",
  facture: "/admin/factures",
  bon_livraison: "/admin/bons-livraison",
  bon_commande: "/admin/bons-commande",
};

export default function DocumentPreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [doc, setDoc] = useState<TradeDocument | undefined>(() => mockDocuments.find((item) => item.id === id));
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadDocument() {
      const apiDoc = await getTradeDocument(id);
      if (!cancelled && apiDoc) {
        setDoc(apiDoc);
        setSource("api");
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (!doc) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-gray-200 bg-white p-6">
        <Link href="/admin/devis" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
        </Link>
        <p className="mt-4 text-sm text-gray-600">Document introuvable ou API inaccessible.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={BACK[doc.type]} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Retour à la liste
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">{source === "api" ? "Document DB" : "Démo locale"}</span>
          <StatusBadge status={doc.status} />
          <PrintButton />
        </div>
      </div>
      {source === "api" && (
        <div className="no-print mb-4">
          <DocumentActions doc={doc} onChanged={() => setReloadKey((k) => k + 1)} />
        </div>
      )}
      <DocumentPreview doc={doc} />
    </div>
  );
}
