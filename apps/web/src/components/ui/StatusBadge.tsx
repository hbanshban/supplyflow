import { documentStatusLabel } from "@supplyflow/shared";

const STYLES: Record<string, string> = {
  // documents
  brouillon: "bg-gray-100 text-gray-700",
  envoye: "bg-blue-100 text-blue-800",
  accepte: "bg-green-100 text-green-800",
  refuse: "bg-red-100 text-red-800",
  expire: "bg-amber-100 text-amber-800",
  partiellement_paye: "bg-amber-100 text-amber-800",
  paye: "bg-green-100 text-green-800",
  annule: "bg-red-100 text-red-800",
  livre: "bg-blue-100 text-blue-800",
  signe: "bg-green-100 text-green-800",
  recu: "bg-green-100 text-green-800",
  cloture: "bg-gray-100 text-gray-700",
  converti_facture: "bg-purple-100 text-purple-800",
  // rental
  disponible: "bg-green-100 text-green-800",
  loue: "bg-blue-100 text-blue-800",
  maintenance: "bg-amber-100 text-amber-800",
  demande: "bg-purple-100 text-purple-800",
  confirme: "bg-blue-100 text-blue-800",
  en_cours: "bg-blue-100 text-blue-800",
  retourne: "bg-gray-100 text-gray-700",
  facture: "bg-green-100 text-green-800",
  // inquiries / users / stock
  nouveau: "bg-purple-100 text-purple-800",
  converti: "bg-green-100 text-green-800",
  clos: "bg-gray-100 text-gray-700",
  actif: "bg-green-100 text-green-800",
  inactif: "bg-gray-100 text-gray-700",
  entree: "bg-green-100 text-green-800",
  sortie: "bg-blue-100 text-blue-800",
  ajustement: "bg-amber-100 text-amber-800",
  stock_bas: "bg-amber-100 text-amber-800",
  ok: "bg-green-100 text-green-800",
  // invoice / delivery-note (raw DB statuses)
  draft: "bg-gray-100 text-gray-700",
  issued: "bg-blue-100 text-blue-800",
  paid: "bg-green-100 text-green-800",
  partial: "bg-amber-100 text-amber-800",
  unpaid: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-800",
  delivered: "bg-green-100 text-green-800",
};

const LABELS: Record<string, string> = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  accepte: "Accepté",
  refuse: "Refusé",
  expire: "Expiré",
  partiellement_paye: "Partiellement payé",
  paye: "Payé",
  annule: "Annulé",
  livre: "Livré",
  signe: "Signé",
  recu: "Reçu",
  cloture: "Clôturé",
  converti_facture: "Converti en facture",
  disponible: "Disponible",
  loue: "Loué",
  maintenance: "Maintenance",
  demande: "Demande",
  confirme: "Confirmé",
  en_cours: "En cours",
  retourne: "Retourné",
  facture: "Facturé",
  nouveau: "Nouveau",
  converti: "Converti",
  clos: "Clos",
  actif: "Actif",
  inactif: "Inactif",
  entree: "Entrée",
  sortie: "Sortie",
  ajustement: "Ajustement",
  stock_bas: "Stock bas",
  ok: "OK",
  draft: "Brouillon",
  issued: "Émise",
  paid: "Payée",
  partial: "Partiellement payée",
  unpaid: "Impayée",
  cancelled: "Annulée",
  delivered: "Livré",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        STYLES[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {LABELS[status] ?? documentStatusLabel(status)}
    </span>
  );
}
