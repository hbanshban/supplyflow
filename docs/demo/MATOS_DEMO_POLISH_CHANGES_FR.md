# Polissage de la démo classique MATOS — récapitulatif

Branche : `feat/matos-demo-polish` (depuis `integration/matos-demo`).
Objectif : finir les parcours de l'application classique pour une démo client fluide.
**CAI reste masqué et désactivé par défaut.**

## Ce qui a été ajouté / corrigé

### Validation API (400 au lieu de 500)
Un champ inconnu ou un corps JSON invalide renvoyait auparavant une **erreur 500**
qui exposait le schéma Prisma. Désormais :
- champ inconnu / valeur invalide → **400 `VALIDATION_ERROR`** (message court, sans fuite) ;
- JSON malformé → **400 `INVALID_JSON`** ;
- contrainte d'unicité → **409 `CONFLICT`** ; enregistrement absent → **404** ;
- authent./permissions inchangées (401/403).
Implémentation : `apps/api/src/http/prisma-error.ts` + `middleware/error-handler.ts`.

### Stock (`/admin/stock`)
- État du stock **par produit** (disponible / seuil / alerte) **et** journal des mouvements.
- Modal d'ajustement réel : produit, emplacement, sens (entrée +/sortie −), quantité, motif.
- Erreurs de validation affichées, rafraîchissement après enregistrement, pas de suppression.

### Factures (`/admin/factures`, aperçu document)
- Liste depuis la base ; aperçu avec **bloc de paiement** (BPM · ETS MATOS FOURNITURES · 1002949).
- Actions de statut : **brouillon → émise → payée / annulée**, transitions invalides refusées (400).
- Aucun encaissement en ligne, aucun paiement fictif.

### Bons de livraison (`/admin/bons-livraison`, aperçu)
- Création depuis un devis accepté ou une facture ; tableau **sans prix**.
- Action **« Marquer livré »** = déclencheur de **sortie de stock** (un mouvement `sale_out`
  par ligne). Idempotent. Aucune livraison automatique — action humaine requise.

### Tableau de bord (`/admin`)
- Indicateurs **réels** issus de la base : produits, stock bas, clients, fournisseurs,
  devis en cours, factures impayées, BL en attente, documents et mouvements récents.
- Repli propre si l'API est injoignable.

### Demandes de devis (site public → `/admin/demandes`)
- Le formulaire public enregistre la demande (nom, téléphone, e-mail, type, message).
- Nouvelle page admin **Ventes → Demandes**. Stockage placeholder documenté
  (voir `docs/PUBLIC_INQUIRY_MVP.md`).

### Fluidité de la démo
- Notifications (succès/erreur), états de chargement et états vides sur les écrans touchés,
  libellés d'action clairs en français.

## Vérifié en local (base réelle)
Connexion → tableau de bord (indicateurs réels) → création client/produit → ajustement de
stock (30) → devis → envoi → acceptation → conversion en facture → émise → payée
(paid→draft refusé 400) → création BL → **marqué livré : stock 30 → 26** (idempotent) →
demande publique enregistrée et visible en admin. CAI : `/admin/assistant-ia` = 404,
endpoints CAI = 403 `feature_disabled`, drapeau tenant = `false`.

## Limites connues
- Statuts BL : le schéma ne connaît que `draft` et `delivered` (les états intermédiaires
  `ready`/`cancelled` demandés nécessiteraient une migration — non faite pour ne pas
  perturber la base partagée entre worktrees).
- Les demandes sont stockées dans `audit_logs` (placeholder), pas dans une table dédiée.
- Impression PDF via le navigateur (pas de génération PDF côté serveur).
