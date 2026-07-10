"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { mockSuppliers, type Supplier } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { createSupplier, listSuppliers } from "@/lib/api-client";

const columns: Column<Supplier>[] = [
  { key: "code", header: "Code", render: (s) => <span className="font-mono text-xs">{s.code}</span> },
  { key: "name", header: "Fournisseur", render: (s) => <span className="font-medium">{s.name}</span> },
  { key: "country", header: "Pays" },
  { key: "contactName", header: "Contact" },
  { key: "phone", header: "Téléphone" },
  { key: "paymentTerms", header: "Conditions", render: (s) => s.paymentTerms ?? "—" },
];

export default function FournisseursPage() {
  const [modal, setModal] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>(mockSuppliers);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const apiSuppliers = await listSuppliers();
      if (!cancelled && apiSuppliers) {
        setSuppliers(apiSuppliers);
        setSource("api");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function reloadSuppliers() {
    const apiSuppliers = await listSuppliers();
    if (apiSuppliers) {
      setSuppliers(apiSuppliers);
      setSource("api");
    }
  }

  return (
    <>
      <PageHeader
        title="Fournisseurs"
        subtitle={`Réseau d'approvisionnement (${source === "api" ? "API SupplyFlow" : "données de démonstration"})`}
        actions={
          <RoleGuard permission="suppliers.write">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau fournisseur
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={suppliers} searchKeys={["name", "country", "contactName"]} emptyTitle="Aucun fournisseur" />
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <FormModal
        open={modal}
        onClose={() => setModal(false)}
        title="Nouveau fournisseur"
        submitLabel="Créer"
        onSubmit={(data) => {
          void (async () => {
            try {
              setError(undefined);
              await createSupplier({
                name: String(data.get("name") ?? ""),
                country: String(data.get("country") ?? ""),
                phone: String(data.get("phone") ?? ""),
                email: String(data.get("email") ?? "")
              });
              await reloadSuppliers();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Création fournisseur impossible.");
            }
          })();
        }}
      >
        <Field label="Raison sociale" name="name" required />
        <Field label="Pays" name="country" required />
        <Field label="Téléphone" name="phone" type="tel" />
        <Field label="E-mail" name="email" type="email" />
      </FormModal>
    </>
  );
}
