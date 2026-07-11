export const DOCUMENT_STATUS_LABELS: Readonly<Record<string, string>> = {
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
  draft: "Brouillon",
  issued: "Émise",
  paid: "Payée",
  partial: "Partiellement payée",
  unpaid: "Impayée",
  cancelled: "Annulée",
  delivered: "Livré"
};

export function documentStatusLabel(status: string): string {
  return DOCUMENT_STATUS_LABELS[status] ?? status;
}
