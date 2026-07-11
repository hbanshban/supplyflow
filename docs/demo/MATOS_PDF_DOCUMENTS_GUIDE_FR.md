# MATOS — Génération de PDF des documents (Devis / Facture / Bon de livraison)

Ce guide décrit la génération **côté serveur** des PDF pour les documents commerciaux MATOS. La fonctionnalité utilise uniquement l'application web et l'API locale ; aucun service externe, aucune API payante, aucun cloud. L'assistant IA/CAI reste masqué et désactivé.

## Deux façons d'obtenir un PDF

| Bouton | Comportement | Rendu |
|---|---|---|
| **Imprimer / PDF** | Ouvre la boîte d'impression du navigateur (`window.print`) sur l'aperçu mis en page. | Dépend du navigateur ; l'utilisateur choisit « Enregistrer en PDF ». Fidèle à l'écran. |
| **Télécharger PDF** | Appelle l'API (`GET /api/v1/…/:id/pdf`) qui **génère le PDF côté serveur** et le télécharge. | PDF identique quel que soit le navigateur, en-tête `application/pdf`, nom de fichier normalisé. |

Les deux boutons sont disponibles sur la page d'aperçu d'un document (`/admin/documents/:id`).

## Points d'accès API

- **Devis** : `GET /api/v1/quotations/:id/pdf`
- **Facture** : `GET /api/v1/invoices/:id/pdf`
- **Bon de livraison** : `GET /api/v1/delivery-notes/:id/pdf`

Chaque appel :
- exige la permission de lecture correspondante (`quotations.read`, `invoices.read`, `delivery_notes.read`) — un accès sans droit renvoie **403** ;
- renvoie **404** pour un identifiant inconnu ;
- renvoie `Content-Type: application/pdf` et `Content-Disposition: attachment; filename="Devis-<numéro>.pdf"` (respectivement `Facture-…`, `Bon-de-livraison-…`) ;
- est une **lecture pure** : la génération ne modifie **jamais** le statut du document, ni le stock, ni le workflow.

## Contenu du PDF

- **Identité MATOS** : raison sociale, adresse, téléphones, e-mail, NIF (lus depuis `company_settings["company_profile"]`).
- **Bloc client** : nom et adresse du client.
- **Lignes** : désignation et quantité ; prix unitaire et total pour le Devis et la Facture. Le **Bon de livraison n'affiche pas de prix** (quantités seulement).
- **Totaux** (Devis / Facture) : sous-total, remise, TVA, total TTC, en **MRU**. La Facture ajoute « Payé » et « Solde dû ».
- **Coordonnées bancaires** (Facture uniquement) : banque, titulaire, numéro de compte. Rappel : le statut « Payée » correspond à une saisie manuelle, pas à un paiement traité en ligne.
- **Zone signature / cachet** : émetteur et client.

## Étapes de démonstration (client)

1. Se connecter à l'espace admin.
2. Ouvrir un document depuis `/admin/devis`, `/admin/factures` ou `/admin/bons-livraison`, puis cliquer sur l'aperçu.
3. Cliquer sur **Télécharger PDF** : le fichier `Devis-<numéro>.pdf` (ou Facture / Bon-de-livraison) est téléchargé.
4. Comparer avec **Imprimer / PDF** (rendu navigateur).
5. Vérifier que le PDF Facture affiche le bloc bancaire et le solde dû, et que le PDF Bon de livraison n'affiche aucun prix.

## Limites actuelles

- Rendu **PDFKit** (typographie simple, police Helvetica) : lisible et fidèle aux données, mais moins riche graphiquement qu'un rendu HTML/Chromium. Le logo n'est pas encore incorporé.
- Génération **à la demande** : le PDF n'est ni stocké ni archivé côté serveur — il est régénéré à chaque téléchargement.
- Pas de signature électronique qualifiée, pas d'envoi automatique (e-mail / WhatsApp), pas d'export par lot.

## Plan d'archivage (étape suivante)

Aujourd'hui la génération est volontairement sans stockage (le modèle `Attachment` existe mais n'est pas utilisé pour ces PDF). Étape future proposée :

1. À l'émission d'une Facture / d'un Bon de livraison, générer le PDF et l'enregistrer via un `Attachment` (métadonnées : type de document, numéro, taille, empreinte SHA-256, date), le binaire étant stocké hors dépôt Git (volume local, puis stockage objet en production).
2. Conserver l'historique par version pour la traçabilité.
3. Ne jamais committer de PDF généré dans Git.

> **Hors périmètre de la démo classique** : paiement en ligne, envoi WhatsApp/e-mail automatique, application mobile native, assistant IA/CAI. Ces éléments restent exclus et désactivés.
