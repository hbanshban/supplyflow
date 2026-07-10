# MATOS — État d'avancement (démo classique)

**Branche :** `feat/matos-demo-polish` (depuis `integration/matos-demo`)
**Validé le :** 2026-07-10, contre une base PostgreSQL locale réelle.
**Assistant IA (CAI) :** masqué et désactivé par défaut — non présenté au client.

> Ce document reflète l'état **vérifié** (pas seulement le code présent). Le flux
> commercial classique a été testé de bout en bout via l'API réelle.

## Ce qui fonctionne (vérifié end-to-end)

Flux complet exécuté sur la base réelle avec un compte admin :

| Étape | Résultat |
|---|---|
| Connexion (login → JWT) | ✅ 200 |
| Liste produits (DB réelle) | ✅ 12 lignes |
| Liste clients (DB réelle) | ✅ 4 lignes |
| Création devis (avec lignes) | ✅ créé, total serveur |
| Devis → Envoyer | ✅ 200 |
| Devis → Marquer accepté | ✅ 200 |
| Devis accepté → Convertir en facture | ✅ facture créée (statut `draft`) |
| Facture : transition invalide `draft → paid` | ✅ **400** `INVALID_STATUS_TRANSITION` (comportement correct : `draft → issued → paid`) |
| Création bon de livraison depuis le devis | ✅ créé |
| Résumé de stock | ✅ 12 lignes |
| Endpoint CAI avec un token admin valide | ✅ **403 feature_disabled** (CAI reste fermé) |

## Statut par module (UI admin)

| Module | Route | Statut |
|---|---|---|
| Connexion | `/admin/login` | ✅ fonctionnel |
| Tableau de bord | `/admin` | ✅ métriques DB |
| Produits | `/admin/produits` | ✅ DB réelle, création |
| Catégories | `/admin/categories` | ✅ DB réelle |
| Clients | `/admin/clients` | ✅ DB réelle, création |
| Fournisseurs | `/admin/fournisseurs` | ✅ DB réelle |
| Stock | `/admin/stock` | ✅ état + journal + ajustement |
| Devis | `/admin/devis` | ✅ liste + création + actions |
| Factures | `/admin/factures` | ✅ liste + statuts + bloc paiement BPM |
| Bons de livraison | `/admin/bons-livraison` | ✅ liste + création + sortie stock à la livraison |
| Demandes (site → admin) | `/admin/demandes` | ✅ liste des demandes |
| Aperçu / impression document | `/admin/documents/:id` | ✅ Devis / Facture / BL, bouton imprimer |

Actions document (toutes déclenchées par un humain, aucune automatisation) :
envoyer devis · marquer accepté · convertir en facture · créer BL · marquer
facture émise/payée/annulée · marquer BL livré (déclenche la sortie de stock).

## Corrections apportées dans cette branche

1. **10 erreurs TypeScript** issues de la fusion (bloquaient `build:web`) :
   - `DocumentActions.tsx` : `void (await x) || undefined` (toujours falsy) → corps explicite.
   - `stock/page.tsx` + `StockSummaryRow` : ligne sans `id` pour `DataTable` → `id` ajouté (miroir de `productId`).
2. **Bug 500 → 400 réel** : un payload de devis avec `items` non-liste faisait planter
   `normalizeQuotationItems` (`.map`) en 500. Corrigé : garde défensive dans la fonction
   + rejet explicite `400` dans la route (« items doit être une liste »).
3. **4 tests de non-régression** ajoutés (produit/stock/client/devis → 400, jamais 500).

## Vérifications de sécurité / périmètre

- Bootstrap MATOS **idempotent** (2 exécutions : 1 tenant, 5 rôles, 31 permissions,
  12 produits, 4 clients, 5 séquences — aucun doublon).
- Drapeau `ai_sales_assistant` = **false** après bootstrap.
- CAI masqué : élément de menu filtré, `/admin/assistant-ia` → **404**, proxy
  `/api/admin/assistant/draft-quotation` → **404**, endpoints `/api/v1/cai/*` → **403**.
- Aucun appel IA externe. Aucune intégration CAI live. Aucun secret commité.

## Contrôles automatisés

- `npm run typecheck` : **0 erreur**
- `npm test` : **45 tests / 11 fichiers, tous verts**
- `npm run build:api` : OK · `npm run build:web` : OK (34 pages)

## Ce qui reste (hors périmètre démo client)

- PDF serveur définitif (aujourd'hui : impression navigateur propre).
- Assistant IA : disponible en interne mais **non proposé** au client (option payante ultérieure).
- Déploiement production : séparé, non réalisé.
