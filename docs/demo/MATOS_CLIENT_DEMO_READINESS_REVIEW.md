# Revue de préparation de la démonstration client MATOS

Date de revue : 11 juillet 2026

## Conclusion

Le MVP classique MATOS est prêt pour une démonstration client locale guidée. Il couvre le site public responsive et le parcours commercial principal dans l'administration : catalogue, clients, fournisseurs, stock, devis, factures et bons de livraison.

La démonstration doit rester centrée sur ce périmètre métier. L'assistant IA/CAI est une option ultérieure : il est masqué dans l'administration et désactivé par défaut côté API et tenant.

## Ce qui est prêt à montrer

### Site public responsive

- Accueil et présentation de MATOS
- Catalogue produits
- Présentation des services
- Formulaire de demande de devis
- Page de contact
- Affichage desktop et navigateur mobile

### Administration

- Connexion administrateur
- Tableau de bord alimenté par la base locale
- Produits et catégories
- Clients et fournisseurs
- État du stock et journal des mouvements
- Entrées et sorties de stock avec motif
- Demandes et devis
- Aperçu et impression d'un devis
- Acceptation d'un devis et conversion en facture
- Statuts réels des factures
- Création et suivi des bons de livraison
- Aperçu et impression des documents commerciaux
- Utilisateurs, rôles et permissions de base

### Données utilisées

Les captures et le scénario reposent uniquement sur une base PostgreSQL locale initialisée avec `configs/matos.initial.config.json`. Le jeu de démonstration comprend notamment dix produits, cinq catégories, deux clients, deux fournisseurs, un dépôt, des mouvements de stock, un devis et une facture. Il ne s'agit pas de données de production.

Les quinze captures se trouvent dans `docs/demo/screenshots/matos-client/`. Elles couvrent le site public desktop/mobile, la connexion, le tableau de bord, les produits, les clients, le stock, les devis, les factures et les bons de livraison.

## Ce qui ne doit pas être promis à ce stade

- Déploiement ou exploitation en production
- Application mobile native
- Paiement en ligne ou rapprochement bancaire automatisé
- Intégration WhatsApp API ; elle doit faire l'objet d'un devis séparé
- Assistant IA commercial/CAI dans l'offre initiale
- Envoi automatique d'e-mails ou de documents
- Comptabilité complète, fiscalité réglementaire certifiée ou intégration bancaire
- Navigation hors ligne ou synchronisation multi-site avancée
- Sauvegardes, reprise après sinistre et supervision de niveau production déjà opérées
- Garantie de compatibilité avec tous les modèles d'imprimantes sans recette client

## Limites connues

- L'impression/PDF utilise actuellement la fonction d'impression du navigateur.
- Le jeu de démonstration est volontairement réduit et doit être nettoyé avant chaque présentation.
- Les contrôles de rôles doivent être revus avec les responsabilités réelles de MATOS.
- Les exports, sauvegardes et procédures de restauration restent à durcir.
- Les achats fournisseurs, alertes avancées et locations nécessitent encore du travail produit.
- La validation finale des libellés, taxes, remises, numérotation et modèles de document doit être faite avec MATOS.

## Vérifications réalisées

- Génération et validation Prisma réussies
- 45 tests API réussis
- Typecheck API et web réussi
- Builds API et web réussis
- Migration locale sans changement en attente
- Bootstrap tenant exécuté deux fois avec les mêmes compteurs
- Routes `/`, `/admin/login`, `/admin`, `/admin/produits`, `/admin/clients`, `/admin/stock`, `/admin/devis`, `/admin/factures` et `/admin/bons-livraison` accessibles localement
- Santé API locale OK
- `CAI_TOOLS_ENABLED=false` par défaut
- `showAiAssistantInAdmin=false` dans la configuration MATOS

## Script de démonstration conseillé

1. Présenter l'accueil public et le positionnement de MATOS.
2. Ouvrir le catalogue et montrer la navigation responsive.
3. Soumettre ou expliquer une demande de devis publique.
4. Se connecter à l'administration.
5. Montrer les indicateurs du tableau de bord.
6. Ouvrir les clients et créer un client de démonstration si nécessaire.
7. Ouvrir les produits, puis montrer le produit utilisé dans le scénario.
8. Ajuster le stock avec une quantité et un motif explicites.
9. Créer un devis, vérifier les lignes et les totaux.
10. Ouvrir l'aperçu puis l'impression du devis.
11. Accepter le devis et le convertir en facture.
12. Montrer le statut réel de la facture et le bloc de paiement MATOS.
13. Créer un bon de livraison depuis le document commercial.
14. Afficher le bon sans prix, le marquer prêt/livré selon le scénario, puis l'imprimer.
15. Conclure avec les prochaines étapes de durcissement et les options séparées, sans présenter l'IA, WhatsApp, le paiement en ligne ou une application native comme déjà inclus.

## Préparation avant rendez-vous

- Réinitialiser et vérifier les données locales de démonstration.
- Tester la connexion et tout le parcours devis → facture → bon de livraison.
- Vérifier le logo, le NIF, les coordonnées bancaires et les coordonnées de MATOS.
- Tester l'impression avec le navigateur et l'imprimante utilisés pendant la présentation.
- Garder l'assistant IA masqué et les intégrations externes désactivées.
- Prévoir un scénario court de secours à partir des captures si un service local ne démarre pas.
