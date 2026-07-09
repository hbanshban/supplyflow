/** DEMO DATA ONLY — replaced by the API later. Products/refs are plausible but fictional. */
import type { Category, Product, StockMovement } from "../types";

export const mockCategories: Category[] = [
  { id: "cat-filtration", name: "Filtration", slug: "filtration", description: "Filtres à huile, gasoil, air et hydrauliques" },
  { id: "cat-freinage", name: "Freinage", slug: "freinage", description: "Plaquettes, disques, tambours et kits de frein" },
  { id: "cat-lubrifiants", name: "Lubrifiants", slug: "lubrifiants", description: "Huiles moteur, hydrauliques et graisses industrielles" },
  { id: "cat-batteries", name: "Batteries", slug: "batteries", description: "Batteries véhicules légers, poids lourds et engins" },
  { id: "cat-pneumatiques", name: "Pneumatiques", slug: "pneumatiques", description: "Pneus VL, PL, génie civil et manutention" },
  { id: "cat-hydraulique", name: "Hydraulique & tuyauterie", slug: "hydraulique", description: "Flexibles, raccords, vannes et tubes techniques" },
  { id: "cat-moteur", name: "Pièces moteur", slug: "moteur", description: "Kits de révision, joints, pompes et turbos" },
  { id: "cat-electricite", name: "Électricité engin", slug: "electricite", description: "Alternateurs, démarreurs, faisceaux et capteurs" },
];

export const mockProducts: Product[] = [
  { id: "p-001", sku: "FIL-H-2205", name: "Filtre à huile moteur HD", categoryId: "cat-filtration", description: "Filtre à huile haute capacité pour moteurs diesel d'engins de chantier.", unit: "pièce", priceMru: 850, priceVisibility: "public", stockQty: 48, minStock: 20, published: true },
  { id: "p-002", sku: "FIL-G-1044", name: "Filtre à gasoil séparateur d'eau", categoryId: "cat-filtration", description: "Filtre séparateur eau/gasoil, compatible groupes électrogènes et camions.", unit: "pièce", priceMru: 1200, priceVisibility: "public", stockQty: 14, minStock: 15, published: true },
  { id: "p-003", sku: "FIL-A-3310", name: "Filtre à air primaire engin", categoryId: "cat-filtration", description: "Élément filtrant primaire pour chargeuses et niveleuses.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 22, minStock: 10, published: true },
  { id: "p-010", sku: "FRN-P-5520", name: "Jeu de plaquettes de frein PL", categoryId: "cat-freinage", description: "Plaquettes renforcées pour poids lourds et bennes de carrière.", unit: "jeu", priceVisibility: "sur_demande", stockQty: 9, minStock: 8, published: true },
  { id: "p-011", sku: "FRN-D-6612", name: "Disque de frein ventilé", categoryId: "cat-freinage", description: "Disque ventilé usiné, diamètre 330 mm.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 6, minStock: 6, published: true },
  { id: "p-020", sku: "LUB-15W40-208", name: "Huile moteur 15W-40 (fût 208 L)", categoryId: "cat-lubrifiants", description: "Huile moteur diesel toutes marques, fût de 208 litres.", unit: "fût", priceMru: 38500, priceVisibility: "public", stockQty: 12, minStock: 5, published: true },
  { id: "p-021", sku: "LUB-HYD68-20", name: "Huile hydraulique ISO 68 (bidon 20 L)", categoryId: "cat-lubrifiants", description: "Fluide hydraulique pour engins TP et presses industrielles.", unit: "bidon", priceMru: 4200, priceVisibility: "public", stockQty: 35, minStock: 12, published: true },
  { id: "p-022", sku: "LUB-GR-EP2", name: "Graisse EP2 multi-usage (cartouche)", categoryId: "cat-lubrifiants", description: "Graisse lithium EP2 pour roulements et articulations.", unit: "cartouche", priceMru: 380, priceVisibility: "public", stockQty: 120, minStock: 40, published: true },
  { id: "p-030", sku: "BAT-12-180", name: "Batterie 12V 180Ah poids lourd", categoryId: "cat-batteries", description: "Batterie démarrage renforcée pour camions et engins.", unit: "pièce", priceMru: 9800, priceVisibility: "public", stockQty: 16, minStock: 8, published: true },
  { id: "p-031", sku: "BAT-12-70", name: "Batterie 12V 70Ah véhicule léger", categoryId: "cat-batteries", description: "Batterie sans entretien pour véhicules légers et pick-up.", unit: "pièce", priceMru: 4500, priceVisibility: "public", stockQty: 28, minStock: 10, published: true },
  { id: "p-040", sku: "PNE-1200R24", name: "Pneu 12.00R24 chantier", categoryId: "cat-pneumatiques", description: "Pneu poids lourd usage mixte route/piste.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 20, minStock: 8, published: true },
  { id: "p-041", sku: "PNE-1775-25", name: "Pneu 17.5-25 chargeuse", categoryId: "cat-pneumatiques", description: "Pneu génie civil pour chargeuses sur pneus.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 8, minStock: 4, published: true },
  { id: "p-050", sku: "HYD-FLX-12", name: "Flexible hydraulique 1/2\" (au mètre)", categoryId: "cat-hydraulique", description: "Flexible 2 tresses acier, serti sur mesure à l'atelier.", unit: "mètre", priceMru: 950, priceVisibility: "public", stockQty: 240, minStock: 100, published: true },
  { id: "p-051", sku: "HYD-VNE-DN50", name: "Vanne à boisseau DN50", categoryId: "cat-hydraulique", description: "Vanne industrielle laiton/inox pour réseaux fluides.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 18, minStock: 6, published: true },
  { id: "p-060", sku: "MOT-KIT-4D", name: "Kit de révision moteur 4 cylindres", categoryId: "cat-moteur", description: "Segments, coussinets, joints — kit complet selon référence moteur.", unit: "kit", priceVisibility: "sur_demande", stockQty: 4, minStock: 3, published: true },
  { id: "p-070", sku: "ELE-ALT-24", name: "Alternateur 24V engin", categoryId: "cat-electricite", description: "Alternateur 24V pour engins de chantier et groupes.", unit: "pièce", priceVisibility: "sur_demande", stockQty: 5, minStock: 4, published: true },
];

export const mockStockMovements: StockMovement[] = [
  { id: "sm-101", date: "2026-07-06", productSku: "LUB-15W40-208", productName: "Huile moteur 15W-40 (fût 208 L)", type: "entree", qty: 10, reason: "Réception fournisseur", ref: "BC-2026-0031" },
  { id: "sm-102", date: "2026-07-06", productSku: "BAT-12-180", productName: "Batterie 12V 180Ah poids lourd", type: "sortie", qty: -4, reason: "Livraison client", ref: "BL-2026-0058" },
  { id: "sm-103", date: "2026-07-05", productSku: "FIL-G-1044", productName: "Filtre à gasoil séparateur d'eau", type: "sortie", qty: -6, reason: "Livraison client", ref: "BL-2026-0057" },
  { id: "sm-104", date: "2026-07-04", productSku: "PNE-1775-25", productName: "Pneu 17.5-25 chargeuse", type: "ajustement", qty: -1, reason: "Inventaire — pneu endommagé", ref: "INV-2026-07" },
  { id: "sm-105", date: "2026-07-03", productSku: "HYD-FLX-12", productName: "Flexible hydraulique 1/2\" (au mètre)", type: "entree", qty: 120, reason: "Réception fournisseur", ref: "BC-2026-0029" },
  { id: "sm-106", date: "2026-07-02", productSku: "LUB-GR-EP2", productName: "Graisse EP2 multi-usage (cartouche)", type: "sortie", qty: -24, reason: "Vente comptoir", ref: "FAC-2026-0102" },
];
