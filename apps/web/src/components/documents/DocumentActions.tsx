"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Download } from "lucide-react";
import type { TradeDocument } from "@supplyflow/shared";
import { useToast } from "@/components/ui/Toast";
import {
  acceptQuotation,
  sendQuotation,
  convertQuotationToInvoice,
  createDeliveryNote,
  updateInvoiceStatus,
  deliverDeliveryNote,
  downloadDocumentPdf
} from "@/lib/api-client";

interface ActionDef {
  label: string;
  run: () => Promise<string | undefined>; // returns a route to navigate to, if any
  tone?: "primary" | "default" | "danger";
}

/**
 * Human-driven document actions. Every transition is an explicit click; the API
 * enforces the valid transitions and returns 400 on an invalid one (shown as a
 * toast). Nothing is automated — no auto-send, no auto-delivery.
 */
export function DocumentActions({ doc, onChanged }: { doc: TradeDocument; onChanged: () => void }) {
  const router = useRouter();
  const { toast, ToastHost } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const actions: ActionDef[] = [];

  if (doc.type === "devis") {
    if (doc.status === "brouillon") {
      actions.push({ label: "Envoyer le devis", tone: "primary", run: async () => { await sendQuotation(doc.id); return undefined; } });
    }
    if (doc.status === "envoye") {
      actions.push({ label: "Marquer accepté", tone: "primary", run: async () => { await acceptQuotation(doc.id); return undefined; } });
    }
    if (doc.status === "accepte") {
      actions.push({
        label: "Convertir en facture",
        tone: "primary",
        run: async () => {
          const res = await convertQuotationToInvoice(doc.id);
          return res?.invoice?.id ? `/admin/documents/${res.invoice.id}` : undefined;
        }
      });
      actions.push({
        label: "Créer un bon de livraison",
        run: async () => {
          const res = await createDeliveryNote({ quotationId: doc.id });
          return res?.id ? `/admin/documents/${res.id}` : undefined;
        }
      });
    }
  }

  if (doc.type === "facture") {
    if (doc.status === "draft") {
      actions.push({ label: "Émettre la facture", tone: "primary", run: async () => { await updateInvoiceStatus(doc.id, "issued"); return undefined; } });
      actions.push({ label: "Annuler la facture", tone: "danger", run: async () => { await updateInvoiceStatus(doc.id, "cancelled"); return undefined; } });
    }
    if (["issued", "partial", "unpaid"].includes(doc.status)) {
      actions.push({ label: "Marquer comme payée", tone: "primary", run: async () => { await updateInvoiceStatus(doc.id, "paid"); return undefined; } });
      actions.push({ label: "Annuler la facture", tone: "danger", run: async () => { await updateInvoiceStatus(doc.id, "cancelled"); return undefined; } });
    }
    if (doc.status !== "cancelled") {
      actions.push({
        label: "Créer le bon de livraison",
        run: async () => {
          const res = await createDeliveryNote({ invoiceId: doc.id });
          return res?.id ? `/admin/documents/${res.id}` : undefined;
        }
      });
    }
  }

  if (doc.type === "bon_livraison" && doc.status !== "livre" && doc.status !== "signe") {
    actions.push({
      label: "Marquer livré (sortie de stock)",
      tone: "primary",
      run: async () => { await deliverDeliveryNote(doc.id); return undefined; }
    });
  }

  async function handle(action: ActionDef) {
    setBusy(action.label);
    try {
      const route = await action.run();
      toast.success(`${action.label} — effectué.`);
      if (route) {
        router.push(route);
      } else {
        onChanged();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action impossible.");
    } finally {
      setBusy(null);
    }
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      await downloadDocumentPdf(doc.type, doc.id);
      toast.success("PDF généré — téléchargement lancé.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Téléchargement du PDF impossible.");
    } finally {
      setDownloading(false);
    }
  }

  const disabled = busy !== null || downloading;

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        onClick={handleDownloadPdf}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-40"
      >
        {downloading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Download className="h-4 w-4" aria-hidden />
        )}
        Télécharger PDF
      </button>
      {actions.map((a) => (
        <button
          key={a.label}
          onClick={() => handle(a)}
          disabled={disabled}
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-40 ${
            a.tone === "primary"
              ? "bg-primary text-white hover:bg-primary-dark"
              : a.tone === "danger"
                ? "border border-red-300 text-red-700 hover:bg-red-50"
                : "border border-gray-300 hover:bg-gray-50"
          }`}
        >
          {busy === a.label && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {a.label}
        </button>
      ))}
      <ToastHost />
    </div>
  );
}
