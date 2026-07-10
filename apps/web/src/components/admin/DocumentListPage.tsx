"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { Field, FormModal } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  createQuotation,
  listCustomers,
  listDeliveryNotes,
  listInvoices,
  listProducts,
  listQuotations
} from "@/lib/api-client";
import type { Customer, Product } from "@supplyflow/shared";

const CONFIG: Record<DocumentType, { title: string; subtitle: string; partner: string; writePermission: Permission }> = {
  devis: { title: "Devis", subtitle: "Créez, envoyez et convertissez vos devis", partner: "Client", writePermission: "quotes.write" },
  facture: { title: "Factures", subtitle: "Factures et suivi des paiements", partner: "Client", writePermission: "invoices.issue" },
  bon_livraison: { title: "Bons de livraison", subtitle: "Livraisons — la confirmation décrémente le stock", partner: "Client", writePermission: "delivery_notes.write" },
  bon_commande: { title: "Bons de commande", subtitle: "Commandes fournisseurs — la réception alimente le stock", partner: "Fournisseur", writePermission: "purchase_orders.write" },
};

export function DocumentListPage({ type }: { type: DocumentType }) {
  const cfg = CONFIG[type];
  const router = useRouter();
  const [apiDocuments, setApiDocuments] = useState<TradeDocument[] | undefined>();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [source, setSource] = useState<"api" | "demo">("demo");
  const rows = apiDocuments ?? mockDocuments.filter((d) => d.type === type);
  const showTotal = type !== "bon_livraison";

  useEffect(() => {
    let cancelled = false;

    async function loadDocuments() {
      const data =
        type === "devis"
          ? await listQuotations()
          : type === "facture"
            ? await listInvoices()
            : type === "bon_livraison"
              ? await listDeliveryNotes()
              : undefined;
      if (cancelled || !data) {
        return;
      }

      setApiDocuments(data);
      setSource("api");
    }

    async function loadFormData() {
      if (type !== "devis") return;
      const [apiCustomers, apiProducts] = await Promise.all([listCustomers(), listProducts()]);
      if (!cancelled) {
        setCustomers(apiCustomers ?? []);
        setProducts(apiProducts ?? []);
      }
    }

    void loadDocuments();
    void loadFormData();

    return () => {
      cancelled = true;
    };
  }, [type]);

  async function reloadDocuments() {
    const data = type === "devis" ? await listQuotations() : undefined;
    if (data) {
      setApiDocuments(data);
      setSource("api");
    }
  }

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
        subtitle={`${cfg.subtitle} (${source === "api" ? "API SupplyFlow" : "données de démonstration"})`}
        actions={
          <RoleGuard permission={cfg.writePermission}>
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau
            </button>
          </RoleGuard>
        }
      />
      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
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
      {type === "devis" && (
        <FormModal
          open={modal}
          onClose={() => setModal(false)}
          title="Nouveau devis"
          submitLabel="Créer le devis"
          onSubmit={(data) => {
            void (async () => {
              try {
                setError(undefined);
                const productId = String(data.get("productId") ?? "");
                const selectedProduct = products.find((product) => product.id === productId);
                const quotation = await createQuotation({
                  customerId: String(data.get("customerId") ?? ""),
                  productId,
                  description: String(data.get("description") ?? "") || selectedProduct?.name || "Article",
                  quantity: Number(data.get("quantity") ?? 1),
                  unitPrice: Number(data.get("unitPrice") ?? selectedProduct?.priceMru ?? 0),
                  notes: String(data.get("notes") ?? "")
                });
                await reloadDocuments();
                router.push(`/admin/documents/${quotation.id}`);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Création devis impossible.");
              }
            })();
          }}
        >
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Client</span>
            <select name="customerId" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              <option value="">Client à définir</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Produit</span>
            <select name="productId" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              <option value="">Ligne libre</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} — {product.name}
                </option>
              ))}
            </select>
          </label>
          <Field label="Description" name="description" />
          <Field label="Quantité" name="quantity" type="number" required />
          <Field label="Prix unitaire MRU" name="unitPrice" type="number" required />
          <Field label="Notes / délai" name="notes" />
        </FormModal>
      )}
    </>
  );
}
