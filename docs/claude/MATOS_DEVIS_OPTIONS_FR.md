# DEVIS — Plateforme digitale MATOS
**Client :** ETS MATOS FOURNITURES — Tevragh Zeina Ilot ZRF 0097, Nouakchott — NIF 00043836
**Prestataire :** [EcoTras / à compléter]
**Date :** [JJ/MM/2026] · **Validité :** 30 jours
**Devis N° :** [DEV-2026-___]

> Les montants sont à compléter après validation des hypothèses (§ Questions du document de proposition). Les charges sont exprimées en **jours-homme (j/h)** pour la transparence. Tout prix de service tiers mentionné est une **estimation à confirmer** auprès du fournisseur concerné.

---

## Option A — Site vitrine professionnel + e-mails + catalogue simple

**Objectif :** remplacer le site actuel par un site moderne bilingue FR/EN avec un catalogue de présentation, et doter l'équipe d'adresses e-mail professionnelles.

### Périmètre
- Site vitrine moderne (accueil, à propos, services, contact) FR/EN, responsive, reprenant et améliorant le contenu existant.
- Catalogue produits et équipements de location **de présentation** (catégories, photos, fiches) — sans gestion de stock.
- Formulaires de contact et de demande de devis (envoi par e-mail), lien WhatsApp direct.
- Configuration de ~10 boîtes e-mail professionnelles `prenom@matosets.com` (Hostinger) avec SPF/DKIM/DMARC.
- SEO de base (balises, sitemap, Google Business à jour).

### Livrables
Site en production sur matosets.com · e-mails opérationnels · guide d'administration du contenu · formation 1 session (2 h).

### Charge et durée estimées
**≈ 12–18 j/h** · **2 à 3 semaines** de délai.

### Montant
| Poste | Charge | Montant (MRU/EUR) |
|---|---|---|
| Conception + développement site | 10–14 j/h | [à compléter] |
| Catalogue initial (jusqu'à 50 fiches fournies par MATOS) | 1–2 j/h | [à compléter] |
| E-mails + DNS + mise en production | 1–2 j/h | [à compléter] |
| **Total Option A** | | **[à compléter]** |

### Hypothèses
Contenus (textes, photos, liste produits) fournis par MATOS · hébergement Hostinger existant conservé · logo existant utilisé.

### Exclusions
Gestion de stock, devis/factures, espace admin métier, réservation en ligne, langue arabe, application mobile.

### Paiement
40 % à la commande · 40 % à la validation de la maquette en préproduction · 20 % à la mise en ligne.

---

## Option B — Système de gestion complet (RECOMMANDÉ)

**Objectif :** l'Option A **plus** un back-office complet de gestion commerciale connecté au site : stock, clients, devis, factures, bons de livraison, rôles utilisateurs — les documents PDF reproduisant vos modèles actuels (DEVIS, FACTURE, BL).

### Périmètre
Tout le contenu de l'Option A, plus :
- **Panneau d'administration** (admin.matosets.com) avec 5 rôles : Super Admin, Manager, Comptable, Responsable Magasin, Agent commercial — permissions différenciées par module.
- **Produits & catégories** avec import Excel, photos, publication sur le site en un clic.
- **Stock** : entrées/sorties/ajustements journalisés, alertes de stock bas, valorisation.
- **Clients** : fiches, historique documents, encours.
- **Devis → Facture → Bon de livraison** : cycle complet, numérotation automatique conforme, génération **PDF fidèle à vos modèles Excel actuels**, conversion en un clic d'un document au suivant, suivi des paiements (espèces, virement, Bankily…) et des impayés.
- **Demandes clients** : les formulaires du site (devis, réservation, contact) arrivent dans une boîte de réception admin et se convertissent en devis.
- **Équipements de location** : catalogue publié sur le site + gestion basique des demandes de réservation (calendrier complet en Option C).
- **Tableau de bord** : ventes, devis en cours, impayés, stock bas, nouvelles demandes.
- **Infrastructure** : déploiement sécurisé (Docker, SSL) sur votre serveur, environnement de test (staging), **sauvegardes automatiques quotidiennes** avec copie externe, journal d'audit basique.

### Livrables
Site public + admin + API en production · documents PDF validés sur vos 3 modèles · comptes utilisateurs configurés · formation par rôle (2 sessions) · guide utilisateur FR · runbook technique · code source livré au client.

### Charge et durée estimées
**≈ 45–60 j/h** · **8 à 10 semaines**, avec démonstrations toutes les 2 semaines.

### Montant
| Poste | Charge | Montant |
|---|---|---|
| Cadrage, maquettes, validation modèles PDF | 4–5 j/h | [à compléter] |
| Socle technique (serveur, sécurité, sauvegardes, staging) | 5–7 j/h | [à compléter] |
| Admin : utilisateurs/rôles, produits, stock, clients | 12–15 j/h | [à compléter] |
| Documents : devis/facture/BL + PDF + paiements | 10–13 j/h | [à compléter] |
| Site public FR/EN + catalogue + formulaires | 8–10 j/h | [à compléter] |
| Recette, formation, mise en production | 6–10 j/h | [à compléter] |
| **Total Option B** | | **[à compléter]** |

### Hypothèses
Serveur dédié fourni par MATOS conforme au minimum requis (audit préalable inclus, sinon VPS payant — coût mensuel en sus, **estimation à fournir**) · données produits fournies via le modèle d'import · un interlocuteur MATOS disponible pour les validations · facturation sans TVA sauf indication contraire (à confirmer).

### Exclusions
Bon de commande fournisseurs complet, calendrier de location avancé, application client PWA, langue arabe, paiement en ligne, WhatsApp Business API, migration d'historique comptable — disponibles en Option C ou par avenant.

### Paiement
30 % à la commande · 25 % à la fin de la phase « Documents » (démo devis→facture→BL) · 25 % à la recette (UAT validée) · 20 % à la mise en production.

---

## Option C — Plateforme avancée + application client (PWA)

**Objectif :** l'Option B **plus** la gestion fournisseurs/achats, le module location complet, les tableaux de bord avancés, la langue arabe et une application client installable (PWA).

### Périmètre
Tout le contenu de l'Option B, plus :
- **Fournisseurs & bons de commande** : cycle complet BC → réception → entrée en stock, PDF BC.
- **Location complète** : calendrier de disponibilité, réservations avec conflits bloqués, cycle demande → confirmation → retour → facturation, cautions et retards.
- **Application client PWA** (app.matosets.com) : compte client, catalogue, demandes de devis, suivi commandes/réservations, téléchargement des documents — installable sur mobile.
- **Tableaux de bord avancés** : tendances, top produits, performance commerciale, rapports Comptable.
- **Journal d'audit complet** + exports Excel généralisés.
- **Site en arabe (RTL)** en plus de FR/EN.
- Notifications e-mail automatiques (devis envoyé, réservation confirmée, alertes stock).

### Livrables
Ceux de l'Option B + PWA en production + rapports/tableaux de bord + documentation étendue.

### Charge et durée estimées
**≈ 75–95 j/h** · **14 à 18 semaines** (livraison par paliers : le périmètre B est mis en production d'abord, les modules C suivent).

### Montant
| Poste | Charge | Montant |
|---|---|---|
| Périmètre Option B | 45–60 j/h | [à compléter] |
| Fournisseurs + bons de commande | 6–8 j/h | [à compléter] |
| Location complète (calendrier, facturation) | 7–9 j/h | [à compléter] |
| PWA client | 10–12 j/h | [à compléter] |
| Dashboards avancés + audit + exports | 4–6 j/h | [à compléter] |
| Langue arabe (RTL) | 3–4 j/h | [à compléter] |
| **Total Option C** | | **[à compléter]** |

### Hypothèses / Exclusions
Comme Option B · WhatsApp Business API et paiement en ligne (Bankily/Masrvi/Sedad) restent **hors périmètre** : étude de faisabilité offerte, chiffrage séparé (frais opérateurs = estimations à confirmer) · application native (App Store / Play Store) hors périmètre — la PWA couvre le besoin ; un empaquetage natif pourra être chiffré ultérieurement.

### Paiement
25 % à la commande · 25 % à la mise en production du périmètre B · 25 % à la livraison location + fournisseurs · 25 % à la livraison PWA et recette finale.

---

## Maintenance et support (optionnel, toutes options)

| Formule | Contenu | Tarif mensuel |
|---|---|---|
| **Essentielle** | Mises à jour de sécurité, surveillance disponibilité, vérification des sauvegardes, support e-mail/WhatsApp (réponse jour ouvré suivant), 2 h de modifications mineures/mois | [à compléter] |
| **Business** | Essentielle + test de restauration trimestriel, 6 h d'évolutions/mois, support prioritaire, rapport mensuel | [à compléter] |

Sans contrat de maintenance : interventions facturées au taux journalier [à compléter], sous réserve de disponibilité. **Garantie incluse dans toutes les options : correction des anomalies pendant 30 jours après mise en production.**

## Coûts tiers récurrents (à la charge du client — estimations à confirmer)
- Renouvellement domaine matosets.com (Hostinger) — *estimation : ordre de 10–20 USD/an, à vérifier sur la facture Hostinger.*
- Hébergement/e-mails Hostinger selon plan actuel — *montant exact sur le compte client.*
- Serveur : gratuit si le serveur fourni convient ; sinon VPS — *estimation à fournir après audit.*
- (Option) Google Workspace, service e-mail transactionnel, WhatsApp Business API — *uniquement si choisis, estimations fournies avant toute souscription.*

## Conditions générales
Devis valable 30 jours · délais exprimés en temps de réalisation à partir du paiement d'acompte et de la fourniture des contenus · le code source et les données appartiennent au client après paiement intégral · toute demande hors périmètre fait l'objet d'un avenant chiffré · le prestataire n'effectue aucune modification DNS ou serveur sans accord écrit du client.
