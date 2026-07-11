# Démonstration client MATOS — application classique

Durée : ~15 minutes. Public : direction MATOS.
Périmètre : voir [MATOS_CLIENT_DEMO_SCOPE_FR.md](./MATOS_CLIENT_DEMO_SCOPE_FR.md).

> **L'assistant IA n'est pas montré et n'est pas mentionné.** Il est désactivé et invisible
> dans cette configuration. S'il est évoqué par le client, voir la section 6.

---

## 0. Préparation (avant l'arrivée du client)

```bash
docker compose -f infra/docker/docker-compose.yml up -d postgres
npm run prisma:migrate
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:3000
```

Vérifications rapides :

```bash
curl http://localhost:4000/health                      # {"status":"ok"}
curl -o /dev/null -s -w "%{http_code}\n" http://localhost:3000/admin/assistant-ia   # 404 attendu
```

Le **404** confirme que le module optionnel est bien masqué. Ne pas l'activer.

Identifiants de démonstration : ceux définis dans `.env`
(`TENANT_BOOTSTRAP_ADMIN_EMAIL` / `TENANT_BOOTSTRAP_ADMIN_PASSWORD`).

---

## 1. Le site public (2 min)

**URL** : `http://localhost:3000`

> « Voici votre site. Le contenu, le logo, les couleurs et vos coordonnées viennent d'un
> fichier de configuration : on peut les changer sans retoucher le code. »

Montrer : accueil → catalogue → location → demande de devis → contact.
Réduire la fenêtre pour montrer l'affichage mobile.

> « Le site est **responsive** : il s'adapte au téléphone. Ce n'est pas une application
> installable depuis Google Play — c'est un point distinct, que l'on peut chiffrer à part. »

---

## 2. Connexion à l'administration (1 min)

**URL** : `http://localhost:3000/admin/login`

> « L'accès est protégé. Chaque utilisateur a un rôle : Super Admin, Manager, Comptable,
> Responsable Magasin, Agent Commercial. Chacun ne voit et ne fait que ce qui le concerne. »

Se connecter → arrivée sur le **tableau de bord**.

---

## 3. Données de l'entreprise (4 min)

| Étape | URL | À dire |
|---|---|---|
| Produits | `/admin/produits` | « Votre catalogue, avec prix et stock. » Créer un produit en direct. |
| Catégories | `/admin/categories` | « Le catalogue est structuré par familles. » |
| Clients | `/admin/clients` | Créer un client en direct. |
| Fournisseurs | `/admin/fournisseurs` | « Vos fournisseurs, pour les achats. » |
| Stock | `/admin/stock` | « L'état du stock, produit par produit, avec les alertes de stock bas. » |

> « Toutes ces données viennent de la vraie base de données, pas d'un écran de maquette. »

---

## 4. Le cycle commercial (6 min) — le cœur de la démonstration

1. **Créer un devis** — `/admin/devis` → « Nouveau ».
   Choisir le client et le produit créés à l'étape 3.
   > « Le numéro de devis est attribué automatiquement : DEV-2026-…. »

2. **Aperçu / impression** — l'application ouvre l'aperçu du document.
   > « La mise en page reprend vos modèles. Le bouton Imprimer produit un PDF via le navigateur. »

3. **Envoyer puis accepter le devis** — le statut passe de *brouillon* → *envoyé* → *accepté*.

4. **Convertir en facture** — une facture est créée à partir du devis accepté.
   > « La facture reprend les lignes du devis et reçoit son propre numéro : FAC-2026-…. »
   Montrer `/admin/factures` puis l'aperçu.

5. **Bon de livraison** — généré à partir du devis/de la facture.
   Montrer `/admin/bons-livraison` puis l'aperçu.
   > « Le bon de livraison ne porte pas les prix : il sert à la remise de la marchandise. »

**Message clé** :
> « Un seul enchaînement : devis → facture → bon de livraison. Les numéros sont attribués
> automatiquement et rien n'est saisi deux fois. »

---

## 5. Ce qu'il ne faut pas survendre

- ❌ « C'est déjà en ligne. » → **Non**, la démonstration est **locale**. La mise en production
  (serveur, domaine, sauvegardes) est un lot séparé.
- ❌ « Vous aurez une application mobile. » → **Non**, le site est **responsive**. Une
  application native est un projet distinct.
- ❌ « Les paiements sont gérés. » → **Non**, le suivi des paiements est manuel ; aucun
  encaissement en ligne.
- ❌ « WhatsApp est automatisé. » → **Non**, il y a un bouton de contact WhatsApp.
- ❌ Ne pas annoncer de délais ou de gains chiffrés non mesurés.
- ❌ Ne pas mentionner l'assistant IA (voir §6).

---

## 6. Si le client parle d'intelligence artificielle

Réponse courte et honnête :

> « Un module optionnel d'aide à la préparation des devis existe. Il n'est pas inclus dans
> cette offre et il n'est pas activé. Il prépare uniquement des **brouillons**, qu'un humain
> doit valider. Nous pourrons vous le présenter séparément si vous le souhaitez, une fois
> votre catalogue en place. »

Ne pas l'ouvrir pendant cette démonstration. Détails :
[MATOS_OPTION_ASSISTANT_IA_FR.md](./MATOS_OPTION_ASSISTANT_IA_FR.md).

---

## 7. Solutions de repli (si une partie de l'interface est incomplète)

L'API est complète ; certaines actions ne sont pas encore exposées dans l'interface.

| Situation | Repli |
|---|---|
| Pas de bouton « créer » pour les **catégories** | Les catégories existantes sont affichées ; en créer une via l'API ou annoncer « écran en cours ». |
| Pas de saisie de **mouvement de stock** dans l'interface | Montrer l'**état du stock** et les mouvements existants ; expliquer que la saisie passe aujourd'hui par les documents (BL) ou l'API. |
| Pas de bouton « créer » pour **facture** / **BL** | C'est **voulu** : ils se créent depuis le devis (conversion) — c'est justement le flux à montrer. |
| Un aperçu affiche des données de démonstration | Se reconnecter (`/admin/login`) : les écrans chargent les vraies données une fois la session active. |
| Une page ne charge pas | Vérifier que l'API tourne (`curl http://localhost:4000/health`) et que la base est démarrée. |

**Règle** : ne jamais improviser une fonctionnalité absente. Dire « cet écran arrive » est
préférable à laisser croire qu'elle existe.


---

## Mise à jour polish (feat/matos-demo-polish)

Désormais **fonctionnels de bout en bout** sur base réelle : ajustement de stock
(entrée/sortie avec motif), actions de statut facture (émise → payée → annulée),
création de bon de livraison depuis un devis et **« Marquer livré »** qui décrémente
le stock, tableau de bord à indicateurs réels, et enregistrement des demandes de devis
du site (menu **Ventes → Demandes**). Ces étapes peuvent être montrées en direct.
L’assistant IA reste masqué (option séparée).
