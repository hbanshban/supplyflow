import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { mockDocuments } from "@supplyflow/shared";
import { DocumentPreview } from "@/components/documents/DocumentPreview";
import { PrintButton } from "@/components/documents/PrintButton";
import { StatusBadge } from "@/components/ui/StatusBadge";

const BACK: Record<string, string> = {
  devis: "/admin/devis",
  facture: "/admin/factures",
  bon_livraison: "/admin/bons-livraison",
  bon_commande: "/admin/bons-commande",
};

export function generateStaticParams() {
  return mockDocuments.map((d) => ({ id: d.id }));
}

export default async function DocumentPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = mockDocuments.find((d) => d.id === id);
  if (!doc) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={BACK[doc.type]} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Retour à la liste
        </Link>
        <div className="flex items-center gap-3">
          <StatusBadge status={doc.status} />
          <PrintButton />
        </div>
      </div>
      <DocumentPreview doc={doc} />
    </div>
  );
}
