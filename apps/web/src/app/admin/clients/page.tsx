"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { mockCustomers, fmtMRU, type Customer } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { createCustomer, listCustomers } from "@/lib/api-client";

const columns: Column<Customer>[] = [
  { key: "code", header: "Code", render: (c) => <span className="font-mono text-xs">{c.code}</span> },
  { key: "name", header: "Client", render: (c) => (
      <div>
        <p className="font-medium">{c.name}</p>
        <p className="text-xs text-gray-500">{c.type === "societe" ? "Société" : "Particulier"}{c.nif ? ` — NIF ${c.nif}` : ""}</p>
      </div>
    ) },
  { key: "phone", header: "Téléphone" },
  { key: "city", header: "Ville" },
  { key: "assignedTo", header: "Commercial", render: (c) => c.assignedTo ?? "—" },
  { key: "outstanding", header: "Encours", className: "text-right", render: (c) => (
      <span className={c.outstandingMru > 0 ? "font-semibold text-amber-600" : "text-gray-500"}>{fmtMRU(c.outstandingMru)}</span>
    ) },
];

export default function ClientsPage() {
  const [modal, setModal] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      const apiCustomers = await listCustomers();
      if (cancelled || !apiCustomers) {
        return;
      }

      setCustomers(apiCustomers);
      setSource("api");
    }

    void loadCustomers();

    return () => {
      cancelled = true;
    };
  }, []);

  async function reloadCustomers() {
    const apiCustomers = await listCustomers();
    if (apiCustomers) {
      setCustomers(apiCustomers);
      setSource("api");
    }
  }

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle={`${customers.length} clients (${source === "api" ? "API SupplyFlow" : "données de démonstration"})`}
        actions={
          <RoleGuard permission="customers.write">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouveau client
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={customers} searchKeys={["name", "code", "phone", "city"]} emptyTitle="Aucun client" />
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <FormModal
        open={modal}
        onClose={() => setModal(false)}
        title="Nouveau client"
        submitLabel="Créer"
        onSubmit={(data) => {
          void (async () => {
            try {
              setError(undefined);
              await createCustomer({
                name: String(data.get("name") ?? ""),
                phone: String(data.get("phone") ?? ""),
                email: String(data.get("email") ?? ""),
                taxIdentifier: String(data.get("nif") ?? ""),
                city: String(data.get("city") ?? "")
              });
              await reloadCustomers();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Création client impossible.");
            }
          })();
        }}
      >
        <Field label="Nom / Raison sociale" name="name" required />
        <Field label="Téléphone" name="phone" type="tel" required />
        <Field label="E-mail" name="email" type="email" />
        <Field label="NIF" name="nif" />
        <Field label="Ville" name="city" />
      </FormModal>
    </>
  );
}
