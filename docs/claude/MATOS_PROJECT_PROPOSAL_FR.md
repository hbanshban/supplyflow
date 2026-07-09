# Proposition de projet — Plateforme digitale MATOS

**Client :** ETS MATOS FOURNITURES — Nouakchott, Mauritanie (matosets.com)
**Prestataire :** EcoTras / [à compléter]
**Date :** Juillet 2026
**Statut :** Proposition — aucun engagement tarifaire définitif avant validation des hypothèses (voir §8)

---

## 1. Contexte et objectifs

MATOS est une entreprise mauritanienne (fondée en 2014) spécialisée dans la fourniture de pièces de rechange industrielles et automobiles, de consommables (lubrifiants, pneus, batteries), et la location d'engins/équipements, avec une clientèle dans les secteurs minier, pétrolier, énergétique et BTP.

L'entreprise dispose aujourd'hui :
- d'un site vitrine WordPress sur **matosets.com** (hébergé chez Hostinger) ;
- de modèles de documents Excel (DEVIS, FACTURE, BON DE LIVRAISON) utilisés manuellement ;
- d'une gestion commerciale et de stock non informatisée.

**Objectif du projet :** doter MATOS d'une présence web professionnelle et d'un système de gestion intégré (ventes, stock, devis, factures, BL, BC, location, clients, fournisseurs), accessible par ~10 employés avec des rôles différenciés, et préparer une future application client (PWA/mobile).

## 2. Audit du site actuel (matosets.com)

### Contenu actuel
- Site vitrine WordPress en **anglais uniquement** : Accueil, À propos, Services, Contact.
- 6 services présentés : pièces détachées industrielles et minières, tuyauterie/matériels techniques, lubrifiants/pneus/batteries, procurement & logistique de projet, stock local et livraison rapide, support technique.
- Positionnement clair vers les secteurs minier, pétrolier et énergétique ; mise en avant du fondateur et d'un processus en 4 étapes.

### Points forts (à réutiliser)
- **Positionnement sectoriel crédible** et bien formulé (mines, énergie, BTP en Mauritanie et Afrique de l'Ouest).
- Contenu rédactionnel de qualité (services, « Why Choose Matos », processus) — réutilisable tel quel comme base.
- Images professionnelles.
- Domaine **matosets.com** établi et référencé — à conserver absolument.

### Points faibles (à remplacer)
- **Anglais uniquement** : le marché mauritanien attend au minimum le **français**, idéalement l'arabe.
- **Aucun catalogue produits** : rien n'est publié (ni pièces, ni équipements de location, ni prix, ni références).
- **Aucune fonctionnalité transactionnelle** : pas de demande de devis structurée, pas de réservation de location.
- Coordonnées (téléphone, e-mail) absentes de la page d'accueil.
- WordPress vitrine : inadapté comme socle pour un catalogue connecté à une gestion de stock temps réel.

### Verdict
Le **contenu** et le **domaine** sont réutilisables ; la **plateforme technique** (WordPress vitrine) doit être remplacée par un site moderne connecté au futur back-office.

## 3. Solution proposée

Une plateforme générique de gestion commerciale et de stock (nom de travail : **SupplyFlow**), déployée avec MATOS comme premier client, composée de :

1. **Site public** (matosets.com) — vitrine multilingue FR/EN (+AR en option), catalogue produits, équipements de location, formulaires de demande de devis / réservation / contact, intégration WhatsApp.
2. **Panneau d'administration** (admin.matosets.com) — ventes, stock, devis, bons de commande, factures, bons de livraison, location/réservations, clients, fournisseurs, utilisateurs et rôles, tableau de bord.
3. **API backend + base de données** (api.matosets.com) — cœur du système, génération PDF/Excel des documents (reprenant la mise en page des modèles Excel existants), notifications e-mail.
4. **Plus tard :** application client PWA/mobile (app.matosets.com).

### Rôles prévus
Super Admin · Manager · Comptable · Responsable Magasin · Agent commercial / Vendeur — avec droits différenciés par module (détail dans la spécification fonctionnelle).

### Architecture d'hébergement (recommandation)
- **Hostinger (existant)** : domaine, DNS, boîtes e-mail professionnelles (~10 comptes `prenom@matosets.com`).
- **Serveur dédié (existant, gratuit)** : backend, base de données PostgreSQL, panneau admin, site web — le tout conteneurisé (Docker) derrière nginx avec certificats SSL et sauvegardes automatiques.

## 4. Les trois options proposées

| | Option A — Vitrine Pro | Option B — Système de gestion (recommandé) | Option C — Plateforme avancée |
|---|---|---|---|
| Site vitrine moderne FR/EN | ✔ | ✔ | ✔ |
| E-mails professionnels (~10) | ✔ | ✔ | ✔ |
| Catalogue produits simple | ✔ | ✔ | ✔ |
| Formulaires demande devis/contact | ✔ (e-mail) | ✔ (intégré au système) | ✔ |
| Admin : stock, clients, fournisseurs | — | ✔ | ✔ |
| Devis / Facture / BL / BC + PDF | — | ✔ | ✔ |
| Rôles et permissions (5 rôles) | — | ✔ | ✔ |
| Module location + réservations | — | basique | complet |
| Tableaux de bord avancés, audit log | — | basique | ✔ |
| Application client PWA | — | — | ✔ |
| Durée indicative | 2–3 semaines | 8–10 semaines | 14–18 semaines |

Le détail complet (périmètre, livrables, hypothèses, exclusions, maintenance, jalons de paiement) figure dans **MATOS_DEVIS_OPTIONS_FR.md**.

## 5. Démarche projet

1. **Cadrage** (atelier ~2h) : validation du périmètre, collecte des données produits, validation des modèles de documents.
2. **Conception** : maquettes du site et de l'admin, validation client.
3. **Développement itératif** : livraisons intermédiaires visibles toutes les 2 semaines.
4. **Recette et formation** : tests avec les équipes MATOS, formation des utilisateurs par rôle (support de formation fourni).
5. **Mise en production** : bascule DNS, migration douce (l'ancien site reste en ligne jusqu'à la bascule).
6. **Garantie et maintenance** : correction des anomalies incluse 30 jours après mise en production ; contrat de maintenance optionnel ensuite.

## 6. Ce qui est demandé à MATOS

- Accès Hostinger (domaine/DNS/e-mail) au moment de la mise en production uniquement.
- Logo vectoriel ou haute résolution, textes/photos complémentaires.
- Liste initiale des produits et équipements (un modèle Excel d'import sera fourni).
- Un interlocuteur unique pour les validations.

## 7. Risques identifiés

| Risque | Impact | Mitigation |
|---|---|---|
| Serveur « gratuit » : specs/fiabilité inconnues | Indisponibilité du système | Audit du serveur avant démarrage ; plan B : VPS payant (~coût mensuel à confirmer, estimation) |
| Données produits non structurées | Retard de mise en ligne du catalogue | Modèle d'import Excel + assistance à la saisie (option) |
| Connectivité internet locale variable | Expérience utilisateur | Application admin légère, PWA avec cache hors-ligne (Option C) |
| Périmètre extensible (« encore une petite chose ») | Dérive budget/délai | Périmètre contractuel par option + avenants |
| E-mail Hostinger : délivrabilité | E-mails clients en spam | Configuration SPF/DKIM/DMARC ; si insuffisant, service e-mail transactionnel (coût estimé, à valider) |

## 8. Questions à clarifier avant chiffrage définitif

1. Volume : combien de références produits et d'équipements de location au démarrage ?
2. Le serveur « gratuit » : caractéristiques exactes (CPU/RAM/disque, OS, localisation, garantie de disponibilité) ?
3. Facturation : MATOS est-il assujetti à la TVA ? Numérotation légale des factures en Mauritanie à respecter ?
4. Les prix doivent-ils être publics sur le site, visibles uniquement sur devis, ou par client ?
5. Langue arabe : requise dès le lancement ou en phase 2 ?
6. Paiements en ligne : prévus à terme (Bankily, Masrvi, Sedad…) ?
7. Qui saisit le catalogue initial : MATOS ou prestation d'assistance à la saisie ?
8. Nombre d'utilisateurs simultanés attendus et croissance prévue ?
9. E-mails professionnels : Hostinger Email suffit-il, ou préférence pour Google Workspace (coût par utilisateur, estimation à fournir) ?
10. Existe-t-il un historique clients/stock (Excel) à migrer ?

---

*Les montants et prix de services tiers mentionnés dans les documents associés sont des estimations à confirmer et sont clairement marqués comme tels.*
