"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { mockBookings, fmtDate, type Booking } from "@supplyflow/shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FormModal, Field } from "@/components/ui/FormModal";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { StatusBadge } from "@/components/ui/StatusBadge";

const columns: Column<Booking>[] = [
  { key: "equipmentName", header: "Équipement", render: (b) => <span className="font-medium">{b.equipmentName}</span> },
  { key: "customerName", header: "Client" },
  { key: "period", header: "Période", render: (b) => `${fmtDate(b.from)} → ${fmtDate(b.to)}` },
  { key: "siteLocation", header: "Site" },
  { key: "status", header: "Statut", render: (b) => <StatusBadge status={b.status} /> },
];

export default function ReservationsPage() {
  const [modal, setModal] = useState(false);
  return (
    <>
      <PageHeader
        title="Réservations"
        subtitle="Cycle : demande → confirmé → en cours → retourné → facturé (données de démonstration)"
        actions={
          <RoleGuard permission="rentals.manage">
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden /> Nouvelle réservation
            </button>
          </RoleGuard>
        }
      />
      <DataTable columns={columns} rows={mockBookings} searchKeys={["equipmentName", "customerName", "siteLocation"]} emptyTitle="Aucune réservation" />
      <FormModal open={modal} onClose={() => setModal(false)} title="Nouvelle réservation" submitLabel="Créer (démo)">
        <Field label="Équipement (code)" name="equipment" required placeholder="ENG-GE-150" />
        <Field label="Client" name="customer" required />
        <Field label="Du" name="from" type="date" required />
        <Field label="Au" name="to" type="date" required />
        <Field label="Site / chantier" name="site" />
      </FormModal>
    </>
  );
}
