# Admin UX Flow — SupplyFlow

## Navigation (sidebar groups)

- **Général** : Tableau de bord · Espace vendeur
- **Catalogue** : Produits · Catégories · Stock
- **Ventes** : Devis · Factures · Bons de livraison · Clients
- **Achats** : Bons de commande · Fournisseurs
- **Location** : Engins & équipements · Réservations
- **Administration** : Utilisateurs & rôles · Paramètres société

Mobile: sidebar collapses behind a burger menu; all tables scroll horizontally.

## Role-based visibility

`RoleGuard permission="…"` wraps every mutating action (create buttons, adjustments).
Current placeholder evaluates the **mock current user** against the seed role matrix
(`ROLE_PERMISSIONS` in `@supplyflow/shared`) — the same permission codes the API will
enforce server-side. The Utilisateurs page displays the full matrix for transparency.

| Screen | super_admin | manager | comptable | magasin | commercial |
|---|---|---|---|---|---|
| Dashboard | ✔ | ✔ | ✔ (finance) | ✔ (stock) | ✔ (ventes) |
| Espace vendeur | ✔ | ✔ | — | — | ✔ |
| Produits (write) | ✔ | ✔ | lecture | ✔ | lecture |
| Stock (ajuster) | ✔ | ✔ | lecture | ✔ | lecture |
| Devis (créer) | ✔ | ✔ | lecture | lecture | ✔ |
| Factures (émettre/paiements) | ✔ | ✔ | ✔ | lecture | lecture |
| BL (créer/confirmer) | ✔ | ✔ | lecture | ✔ | lecture |
| BC / Fournisseurs (write) | ✔ | ✔ | lecture | ✔ | — |
| Location (gérer) | ✔ | ✔ | lecture | lecture | ✔ |
| Utilisateurs / Paramètres | ✔ | lecture | — | — | — |

## Key flows

### Espace vendeur (agent au comptoir) — implemented as mock
1. **Recherche rapide** : tape un nom/référence → résultats instantanés avec stock (vert/ambre selon seuil) et prix.
2. **Vérifier le stock** : la quantité disponible est visible dans le résultat de recherche — pas de navigation.
3. **Composer le devis** : ajoute des lignes au panier, ajuste les quantités, total MRU en direct ("+ lignes sur demande" si prix non public).
4. **Client** : sélection dans la liste ou création rapide via modal (nom + téléphone suffisent).
5. **Créer le devis** : dialogue de confirmation → devis créé (mock). *Avec l'API : redirection vers l'aperçu du devis créé.*
6. **Plus tard** : conversion un-clic devis → facture → BL depuis la page document (statuts déjà modélisés).

### Cycle documentaire (devis → facture → BL)
- Listes filtrables par recherche; chaque n° ouvre l'**aperçu** (`/admin/documents/[id]`) fidèle au modèle Excel MATOS.
- Aperçu : bouton **Imprimer / PDF** (print CSS propre) + badge de statut.
- Statuts devis : brouillon → envoyé → accepté/refusé/expiré.
- Statuts facture : brouillon → envoyée → partiellement payée → payée (bloc paiement bancaire sur le PDF).
- Statuts BL : brouillon → livré → signé (pas de prix, zone de signature réception).
- BC (achats) : brouillon → envoyé → reçu → clôturé; la réception créera les entrées de stock.

### Stock
- Page = **journal de mouvements** (entrée/sortie/ajustement) — jamais d'édition directe du niveau.
- Ajustement via modal avec motif obligatoire.
- Tuiles : références, sous-seuil, mouvements récents; alertes reprises sur le dashboard.

### Demandes entrantes (site → admin)
Les formulaires publics (devis, réservation, contact) alimentent la boîte "Demandes entrantes"
du dashboard (mock) : nouveau → en cours → converti/clos. *Avec l'API : bouton "Convertir en
devis" pré-remplissant l'Espace vendeur.*

### Location
- Parc : état disponible/loué/maintenance + publication sur le site.
- Réservations : demande → confirmé → en cours → retourné → facturé; les conflits de période seront bloqués côté API (contrainte d'exclusion).

## Conventions UI
- Actions principales : bouton plein `bg-primary`; actions secondaires : bordure grise.
- Toute mutation destructive passe par `ConfirmDialog`.
- Tous les états vides utilisent `EmptyState` avec un conseil d'action.
- Badges de statut : libellés français centralisés dans `StatusBadge`.
- Données de démonstration signalées dans les sous-titres et le topbar.
