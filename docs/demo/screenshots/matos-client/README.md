# MATOS — Captures d'écran pour la démonstration client

Captures **locales** du site public et de l'administration MATOS (branche
`feat/matos-demo-polish`), destinées à être montrées au client.

> Ce sont des **captures de démonstration locale**, pas un déploiement de
> production. Données de démonstration (base PostgreSQL locale). L'assistant IA
> (option ultérieure) est **masqué et désactivé** — il n'apparaît sur aucune capture.

| Fichier | Page / route | Description | Type |
|---|---|---|---|
| `01-public-home-desktop.png` | `/` | Page d'accueil : hero, positionnement, CTA devis/WhatsApp | Public · desktop |
| `02-public-catalogue-desktop.png` | `/catalogue` | Catalogue produits avec filtres par catégorie | Public · desktop |
| `03-public-services-desktop.png` | `/services` | Nos services (pièces, tuyauterie, lubrifiants, logistique…) | Public · desktop |
| `04-public-devis-request-desktop.png` | `/devis` | Formulaire « Demande de devis » | Public · desktop |
| `05-public-contact-desktop.png` | `/contact` | Coordonnées et formulaire de contact | Public · desktop |
| `06-public-home-mobile.png` | `/` | Page d'accueil en version mobile (responsive) | Public · mobile |
| `07-admin-login.png` | `/admin/login` | Connexion sécurisée à l'administration | Admin |
| `08-admin-dashboard.png` | `/admin` | Tableau de bord : indicateurs en temps réel (base de données) | Admin |
| `09-admin-products.png` | `/admin/produits` | Liste des produits (données réelles) | Admin |
| `10-admin-customers.png` | `/admin/clients` | Liste des clients | Admin |
| `11-admin-stock.png` | `/admin/stock` | État du stock + journal des mouvements | Admin |
| `12-admin-devis-list.png` | `/admin/devis` | Liste des devis | Admin |
| `13-admin-devis-preview.png` | `/admin/documents/{id}` | Aperçu / impression d'un devis (mise en page MATOS, TOTAL MRU/MRO) | Admin |
| `14-admin-factures.png` | `/admin/factures` | Liste des factures avec statut de paiement | Admin |
| `15-admin-bl.png` | `/admin/bons-livraison` | Liste des bons de livraison | Admin |

## Contexte technique

- Site public **responsive** (desktop + mobile). Ce n'est pas une application
  mobile native ; le site fonctionne dans le navigateur du téléphone.
- Administration : connexion par rôle, données réelles issues de la base locale.
- Impression / PDF : via l'impression du navigateur (mise en page fidèle aux
  modèles MATOS : logo, NIF, blocs société/client, totaux MRU, affichage MRO ×10,
  bloc paiement sur facture, zones de signature).
- **Aucun** assistant IA n'est visible : l'entrée de menu est masquée et la page
  `/admin/assistant-ia` renvoie 404 tant que l'option n'est pas activée.

Capturé en 1440×1000 (desktop) et 390×844 (mobile).
