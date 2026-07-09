/** DEMO DATA ONLY — fictional rental fleet and bookings. */
import type { Equipment, Booking } from "../types";

export const mockEquipment: Equipment[] = [
  { id: "e-001", code: "ENG-GE-150", name: "Groupe électrogène 150 kVA", category: "Énergie", specs: "Diesel, insonorisé, sur remorque", priceVisibility: "sur_demande", status: "disponible", published: true },
  { id: "e-002", code: "ENG-GE-60", name: "Groupe électrogène 60 kVA", category: "Énergie", specs: "Diesel, capotage insonorisé", priceVisibility: "sur_demande", status: "loue", published: true },
  { id: "e-003", code: "ENG-CP-5000", name: "Compresseur d'air 5 m³/min", category: "Air comprimé", specs: "Diesel, 7 bar, 2 sorties", priceVisibility: "sur_demande", status: "disponible", published: true },
  { id: "e-004", code: "ENG-PMP-D80", name: "Motopompe diesel 80 m³/h", category: "Pompage", specs: "Amorçage automatique, châssis mobile", priceVisibility: "sur_demande", status: "disponible", published: true },
  { id: "e-005", code: "ENG-SOU-400", name: "Poste à souder 400 A", category: "Atelier", specs: "Diesel, double poste", priceVisibility: "sur_demande", status: "maintenance", published: false },
  { id: "e-006", code: "ENG-CHG-950", name: "Chargeuse sur pneus 3 m³", category: "Terrassement", specs: "Godet 3 m³, avec opérateur en option", priceVisibility: "sur_demande", status: "disponible", published: true },
];

export const mockBookings: Booking[] = [
  { id: "b-001", equipmentId: "e-002", equipmentName: "Groupe électrogène 60 kVA", customerName: "BTP Chinguetti Sarl (démo)", from: "2026-07-01", to: "2026-07-21", siteLocation: "Chantier Nouakchott Nord", status: "en_cours" },
  { id: "b-002", equipmentId: "e-001", equipmentName: "Groupe électrogène 150 kVA", customerName: "Société Minière du Sahel (démo)", from: "2026-07-15", to: "2026-08-15", siteLocation: "Site Zouérat", status: "demande" },
  { id: "b-003", equipmentId: "e-003", equipmentName: "Compresseur d'air 5 m³/min", customerName: "Atelier Mécanique El Vadel (démo)", from: "2026-06-10", to: "2026-06-24", siteLocation: "Nouadhibou", status: "facture" },
  { id: "b-004", equipmentId: "e-006", equipmentName: "Chargeuse sur pneus 3 m³", customerName: "BTP Chinguetti Sarl (démo)", from: "2026-07-20", to: "2026-07-27", siteLocation: "Carrière PK 28", status: "confirme" },
];
