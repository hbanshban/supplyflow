# Guide de démonstration — Devis → Facture → Bon de livraison

Ce guide décrit le parcours commercial classique MATOS. Il utilise uniquement l'application web et la base locale de démonstration. L'assistant IA/CAI reste masqué et désactivé.

## Règles métier

| Étape | Statut | Effet sur le stock |
|---|---|---|
| Création du devis | Brouillon | Aucun |
| Envoi du devis | Envoyé | Aucun |
| Acceptation du devis | Accepté | Aucun |
| Conversion en facture | Facture brouillon | Aucun |
| Émission de la facture | Émise | Aucun |
| Paiement manuel | Payée | Aucun |
| Création du bon de livraison | Brouillon | Aucun |
| Confirmation de livraison | Livré | Sortie de stock, une fois par ligne produit |

Un bon de livraison créé depuis un devis exige que celui-ci soit accepté ou déjà converti. Une facture annulée ne peut pas servir de source. Une seconde confirmation de livraison est refusée clairement et ne crée aucun mouvement supplémentaire.

## Démonstration client conseillée

1. Se connecter à `/admin/login` puis ouvrir `/admin/devis`.
2. Créer un devis avec un client et au moins un produit disponible.
3. Ouvrir l'aperçu du document et vérifier le numéro, la date, le client, les lignes et les totaux MRU/MRO.
4. Cliquer sur **Envoyer le devis**, puis sur **Marquer accepté**.
5. Cliquer sur **Convertir en facture**. La facture s'ouvre en statut **Brouillon**.
6. Cliquer sur **Émettre la facture**, puis, pour la démonstration d'un règlement manuel, sur **Marquer comme payée**.
7. Vérifier le bloc bancaire BPM / ETS MATOS FOURNITURES / 1002949 dans l'aperçu de facture.
8. Cliquer sur **Créer le bon de livraison**.
9. Vérifier que le BL contient les produits et quantités, mais aucun prix.
10. Ouvrir `/admin/stock` dans un autre onglet et noter la quantité disponible.
11. Sur le BL, cliquer sur **Marquer livré (sortie de stock)**.
12. Rafraîchir le stock : la quantité diminue exactement des quantités livrées et le journal affiche le numéro du BL comme référence.
13. Montrer qu'une seconde livraison est refusée et ne modifie pas le stock.

## Impression et export PDF

Chaque aperçu contient le bouton **Imprimer / PDF**. Il ouvre l'impression du navigateur, identique à `Ctrl+P`.

Pour produire un PDF :

1. Cliquer sur **Imprimer / PDF**.
2. Choisir **Enregistrer au format PDF** comme imprimante/destination.
3. Utiliser le format A4 portrait et l'échelle par défaut.
4. Désactiver les en-têtes/pieds de page du navigateur si celui-ci les ajoute.
5. Vérifier visuellement logo, identité ETS MATOS FOURNITURES, NIF, client, numéro, date, lignes, totaux, banque pour la facture, et zones de signature/cachet.

Le BL est volontairement sans prix. Le devis et la facture affichent les totaux MRU et l'équivalent historique MRO lorsque configuré.

## Erreurs compréhensibles

- Un devis ne peut être accepté avant d'être envoyé.
- Seul un devis accepté peut être converti en facture.
- Une facture ne peut être payée avant d'être émise.
- Une facture annulée ne peut pas créer de BL.
- Un devis non accepté ne peut pas créer de BL.
- Un BL déjà livré ne peut pas déclencher une nouvelle sortie de stock.

L'interface affiche les erreurs API dans un message visible ; aucune transition ne doit échouer silencieusement.

## Éléments exclus

- Paiement en ligne ou confirmation bancaire automatique
- Envoi automatique par e-mail ou WhatsApp API
- Application mobile native
- Signature électronique qualifiée
- PDF généré et archivé côté serveur
- Assistant IA/CAI dans l'offre classique
- Déploiement ou données de production

Le statut **Payée** représente une saisie manuelle par un utilisateur autorisé, pas un paiement traité par SupplyFlow.
