# Plan des prochaines évolutions MATOS

Ce plan privilégie la livraison fiable du système métier classique. Chaque phase doit être validée avec MATOS avant d'ouvrir la suivante. Les options IA, WhatsApp, mobile et paiement restent séparées du périmètre initial.

## Phase 1 — Démonstration client et durcissement de la livraison

Objectif : rendre le parcours actuel répétable, compréhensible et sûr pour une recette client.

- Nettoyer et versionner un jeu de données de démonstration reproductible.
- Finaliser la mise en page impression/PDF des devis, factures et bons de livraison.
- Vérifier logo, NIF, banque, adresses, signatures, MRU/MRO et mentions commerciales.
- Durcir les validations et messages des CRUD clients, fournisseurs, produits et catégories.
- Revoir les états vides, erreurs réseau, confirmations et messages de succès.
- Auditer les mouvements de stock, leur auteur, motif, document source et caractère non supprimable.
- Tester les seuils de stock et les incohérences possibles après annulation/livraison.
- Revoir les rôles et permissions avec les responsabilités réelles de MATOS.
- Ajouter les bases d'export et de sauvegarde, avec une procédure de restauration testée localement.
- Établir une checklist de recette et une démonstration automatisable autant que possible.

Critère de sortie : le scénario client complet peut être rejoué sur une base propre, avec documents imprimables et aucun accès non autorisé évident.

## Phase 2 — Flux métier élargi

Objectif : couvrir les opérations quotidiennes au-delà de la vente simple.

- Bons de commande et commandes fournisseurs.
- Réception fournisseur et rapprochement avec les entrées de stock.
- Alertes de stock bas, rupture et suggestions de réapprovisionnement.
- Durcissement du module de location : disponibilité, réservation, sortie, retour et état matériel.
- Contrôles de séquences et numérotation par type de document/exercice.
- Taxes, remises ligne/document et règles d'arrondi validées avec MATOS.
- Statuts de paiement améliorés : impayé, partiel, payé, annulé, échéance et historique manuel.
- Liens auditables entre devis, facture, bon de livraison, commande et mouvements de stock.
- Exports opérationnels simples pour stock, ventes, clients et fournisseurs.

Critère de sortie : les achats, ventes, livraisons, paiements manuels et locations sont traçables sans tableur parallèle pour le périmètre convenu.

## Phase 3 — Préparation à la production

Objectif : passer d'une démonstration locale à un service exploitable et maintenable.

- Checklist de déploiement par environnement, sans secrets dans Git.
- Configuration du domaine et des e-mails professionnels.
- Gestion complète des comptes administrateurs, activation/désactivation et réinitialisation sécurisée.
- Politique de sauvegarde chiffrée, rétention, restauration testée et responsabilités.
- Supervision de l'API, du web, de PostgreSQL, des tâches planifiées et de l'espace disque.
- Journalisation structurée, identifiants de requête et alertes sans données sensibles.
- Pages d'erreur et traitement cohérent des erreurs métier/techniques.
- Revue de sécurité : authentification, sessions, RBAC, validation, uploads, dépendances et audit.
- Tests de charge ciblés et objectifs de disponibilité réalistes.
- Procédure de mise à jour, retour arrière et support client.
- Recette sur les navigateurs, écrans et imprimantes réellement utilisés.

Critère de sortie : déploiement reproductible, sauvegarde/restauration prouvée, contrôles de sécurité validés et responsabilités d'exploitation acceptées.

## Phase 4 — Options et ventes additionnelles ultérieures

Ces éléments doivent avoir un périmètre, un prix, une sécurité et une recette séparés :

- Assistant IA commercial alimenté par CAI, limité à des outils explicitement autorisés et audités.
- Intégration WhatsApp API officielle pour demandes, notifications et documents autorisés.
- Application mobile native pour les usages confirmés par MATOS.
- Paiement en ligne avec prestataire, conformité et rapprochement adaptés.
- Packaging SaaS multi-tenant, facturation, isolation, quotas et administration opérateur.

L'activation de l'assistant IA nécessite une décision contractuelle explicite. Jusqu'alors, `CAI_TOOLS_ENABLED` et `showAiAssistantInAdmin` restent désactivés.

## Ordre recommandé du prochain sprint

1. Atelier MATOS de validation des documents, statuts, rôles et données de référence.
2. Tests de parcours automatisés devis → facture → bon de livraison → stock.
3. Durcissement impression/PDF et audit stock.
4. Sauvegarde/export minimal avec test de restauration.
5. Recette client Phase 1 et gel du périmètre avant Phase 2.

## Indicateurs de suivi

- Taux de réussite du scénario de démonstration complet.
- Nombre d'erreurs de validation qui produisent encore une erreur serveur.
- Documents imprimés sans correction manuelle.
- Mouvements de stock rattachés à un motif, un auteur et un document source.
- Permissions testées par rôle.
- Temps de restauration d'une sauvegarde locale.
- Anomalies ouvertes/fermées pendant la recette MATOS.
