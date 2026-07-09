/** DEMO DATA ONLY — all customers and suppliers are fictional. */
import type { Customer, Supplier, Inquiry } from "../types";

export const mockCustomers: Customer[] = [
  { id: "c-001", code: "CLI-0001", name: "Société Minière du Sahel (démo)", type: "societe", nif: "00120045", phone: "+222 45 00 00 01", email: "achats@sms-demo.mr", city: "Zouérat", assignedTo: "Cheikh Diallo", outstandingMru: 184500 },
  { id: "c-002", code: "CLI-0002", name: "BTP Chinguetti Sarl (démo)", type: "societe", nif: "00230078", phone: "+222 45 00 00 02", email: "contact@btpc-demo.mr", city: "Nouakchott", assignedTo: "Aminata Sow", outstandingMru: 0 },
  { id: "c-003", code: "CLI-0003", name: "Transport Trarza Express (démo)", type: "societe", phone: "+222 45 00 00 03", city: "Rosso", assignedTo: "Cheikh Diallo", outstandingMru: 42600 },
  { id: "c-004", code: "CLI-0004", name: "Atelier Mécanique El Vadel (démo)", type: "societe", phone: "+222 45 00 00 04", city: "Nouadhibou", assignedTo: "Aminata Sow", outstandingMru: 0 },
  { id: "c-005", code: "CLI-0005", name: "Mohamed Ould Ahmed (démo)", type: "particulier", phone: "+222 45 00 00 05", city: "Nouakchott", outstandingMru: 0 },
];

export const mockSuppliers: Supplier[] = [
  { id: "s-001", code: "FRS-0001", name: "Global Parts Trading FZE (démo)", country: "Émirats Arabes Unis", contactName: "R. Kumar", phone: "+971 50 000 0001", email: "sales@gpt-demo.ae", paymentTerms: "30% avance, solde avant expédition" },
  { id: "s-002", code: "FRS-0002", name: "Ibérica Recambios SL (démo)", country: "Espagne", contactName: "M. García", phone: "+34 600 000 002", email: "export@iberica-demo.es", paymentTerms: "Virement à commande" },
  { id: "s-003", code: "FRS-0003", name: "Dakar Auto Import (démo)", country: "Sénégal", contactName: "A. Ndiaye", phone: "+221 77 000 0003", paymentTerms: "Comptant" },
  { id: "s-004", code: "FRS-0004", name: "Maghreb Lubrifiants SA (démo)", country: "Maroc", contactName: "S. Benali", phone: "+212 600 000 004", email: "ventes@ml-demo.ma", paymentTerms: "60 jours" },
];

export const mockInquiries: Inquiry[] = [
  { id: "inq-001", date: "2026-07-08", source: "site", kind: "devis", subject: "Demande de devis — 20 filtres FIL-H-2205", name: "Société Minière du Sahel (démo)", phone: "+222 45 00 00 01", status: "nouveau" },
  { id: "inq-002", date: "2026-07-08", source: "whatsapp", kind: "reservation", subject: "Location groupe électrogène 150 kVA — 2 semaines", name: "BTP Chinguetti Sarl (démo)", phone: "+222 45 00 00 02", status: "en_cours" },
  { id: "inq-003", date: "2026-07-07", source: "site", kind: "contact", subject: "Disponibilité pneus 12.00R24", name: "Transport Trarza Express (démo)", phone: "+222 45 00 00 03", status: "nouveau" },
  { id: "inq-004", date: "2026-07-05", source: "telephone", kind: "devis", subject: "Kit révision moteur + joints", name: "Atelier Mécanique El Vadel (démo)", phone: "+222 45 00 00 04", status: "converti" },
];
