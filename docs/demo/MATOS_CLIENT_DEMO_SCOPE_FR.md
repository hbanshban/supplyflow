# MATOS — Périmètre de la démonstration client

Ce document délimite ce qui est **montré et livrable** dans la première étape, et ce qui
**n'en fait pas partie**. Il sert de référence commune avant toute démonstration.

---

## 1. Ce qui est inclus

### Site web public (responsive)
- Pages : accueil, à propos, services, catalogue, location d'engins, demande de devis, contact.
- **Responsive** : s'affiche correctement sur téléphone, tablette et ordinateur.
- Bouton WhatsApp et formulaire de demande de devis.
- Contenu et identité MATOS (logo, couleurs, coordonnées) pilotés par configuration.

### Application d'administration (back-office)
- **Connexion sécurisée** avec rôles et permissions (Super Admin, Manager, Comptable,
  Responsable Magasin, Agent Commercial).
- **Tableau de bord** : indicateurs de synthèse.
- **Produits / catalogue** : consultation, création, catégories.
- **Clients** : consultation, création.
- **Fournisseurs** : consultation, création.
- **Stock** : état du stock par produit, mouvements d'entrée/sortie, alertes de stock bas.
- **Devis** : création, envoi, acceptation, aperçu, impression.
- **Factures** : conversion d'un devis accepté en facture, consultation, aperçu.
- **Bons de livraison** : génération à partir d'un devis ou d'une facture, consultation, aperçu.
- **Impression / PDF** : via l'impression du navigateur (mise en page fidèle aux modèles MATOS).
- Numérotation automatique des documents (DEV-…, FAC-…, BL-…).
- Journal d'audit des actions.

### Technique
- Base de données PostgreSQL, données réelles (pas de maquette).
- Configuration par client (multi-société possible ultérieurement).

---

## 2. Ce qui n'est PAS inclus

| Non inclus | Précision |
|---|---|
| **Application mobile native (Android / iOS)** | Le site web est **responsive** et s'utilise très bien sur mobile. Une application native installable depuis les stores est un **projet distinct**. |
| **Assistant IA commercial (CAI)** | **Non inclus** dans cette offre. Proposé plus tard en **option payante séparée** — voir [MATOS_OPTION_ASSISTANT_IA_FR.md](./MATOS_OPTION_ASSISTANT_IA_FR.md). |
| **Automatisation WhatsApp (API Business)** | Aujourd'hui : bouton de contact WhatsApp. La réception/automatisation des demandes via l'API WhatsApp Business est hors périmètre. |
| **Paiements en ligne** | Aucun encaissement en ligne. Le suivi des paiements reste manuel. |
| **Mise en production / hébergement** | La démonstration est **locale**. La mise en ligne (serveur, domaine, sauvegardes, TLS) fait l'objet d'un accord séparé. |
| **Reprise de l'historique** | L'import de données existantes (Excel, ancien logiciel) est un lot séparé. |
| **Formation approfondie / support** | Une prise en main est prévue ; le support continu se contractualise à part. |

---

## 3. Points à énoncer clairement au client

1. **Le web responsive n'est pas une application native.** Le site fonctionne parfaitement
   sur téléphone via le navigateur ; il n'est pas installé depuis Google Play / App Store.
   Une application native peut être chiffrée séparément.
2. **L'assistant IA n'est pas dans l'offre initiale.** Il n'est ni activé, ni visible.
   Il pourra être proposé ensuite, comme **module optionnel**, s'il apporte une valeur réelle.
3. **La démonstration tourne en local**, sur une base de données réelle. Ce n'est pas encore
   un déploiement de production.
4. **Aucune donnée n'est envoyée à un service externe** pendant la démonstration.

---

## 4. Suite possible (à chiffrer séparément)

- Mise en production (serveur, domaine, TLS, sauvegardes, surveillance).
- Import du catalogue et des clients existants.
- Module **Assistant IA commercial** (option).
- Application mobile native.
- Automatisation WhatsApp, paiements en ligne, tableaux de bord avancés.


---

## Mise à jour polish (feat/matos-demo-polish)

Désormais **fonctionnels de bout en bout** sur base réelle : ajustement de stock
(entrée/sortie avec motif), actions de statut facture (émise → payée → annulée),
création de bon de livraison depuis un devis et **« Marquer livré »** qui décrémente
le stock, tableau de bord à indicateurs réels, et enregistrement des demandes de devis
du site (menu **Ventes → Demandes**). Ces étapes peuvent être montrées en direct.
L’assistant IA reste masqué (option séparée).
