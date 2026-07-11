# MATOS — Archivage des PDF commerciaux

## Principe

SupplyFlow génère et archive automatiquement un PDF immuable lorsqu'un document atteint un état métier important :

- facture **émise** : version 1 ;
- facture **payée** : nouvelle version reflétant le paiement ;
- bon de livraison **livré** : version 1.

Une répétition du même événement ne crée pas de doublon. Une facture payée produit volontairement une version supplémentaire après la version émise.

## Stockage

Le binaire PDF n'est jamais stocké dans Git ni dans PostgreSQL. Il est écrit sous la racine configurée par `SUPPLYFLOW_STORAGE_PATH`. Sans configuration, la racine locale est `var/storage/`, ignorée par Git.

Structure :

```text
var/storage/<tenant>/<type-document>/<id-document>/<nom>-v<version>.pdf
```

Le chemin est abstrait par le champ `storageProvider=local` et `storageKey`. Une migration ultérieure vers un stockage objet peut conserver le même contrat de métadonnées.

## Métadonnées enregistrées

Le modèle `Attachment` contient :

- type et identifiant du document propriétaire ;
- numéro du document dans `metadata` ;
- version et événement d'archivage ;
- nom du fichier ;
- type MIME `application/pdf` ;
- taille en octets ;
- empreinte SHA-256 ;
- fournisseur et clé de stockage ;
- auteur de la transition, lorsqu'il est disponible ;
- date de création gérée par la base.

## Garanties métier

- L'archivage ne crée aucun mouvement de stock.
- Le stock du BL ne sort qu'au moment de la confirmation de livraison, selon le flux existant.
- La création du PDF et de sa métadonnée fait partie de la transaction de changement de statut. En cas d'échec, le statut métier est annulé ; le service tente également de supprimer tout fichier incomplet.
- Les PDF sont privés par défaut.
- Aucun service externe, paiement en ligne, WhatsApp API ou CAI n'est appelé.

## Exploitation locale

1. Définir éventuellement `SUPPLYFLOW_STORAGE_PATH` vers un dossier persistant hors dépôt.
2. Émettre ou payer une facture, ou livrer un BL.
3. Vérifier l'enregistrement `attachments` correspondant au document.
4. Vérifier le fichier via sa `storageKey` et comparer son SHA-256 au champ `checksum`.
5. Sauvegarder ensemble la base PostgreSQL et la racine de stockage : l'une sans l'autre ne constitue pas une archive restaurable.

## Limites actuelles

- Le téléchargement à la demande existant régénère encore un PDF courant ; l'indicateur/liste des versions archivées dans l'administration pourra être ajouté lors d'un petit lot UI dédié.
- Le stockage local convient au développement et à une installation mono-serveur avec sauvegarde. La production devra utiliser un volume persistant sauvegardé ou un stockage objet privé.
- L'archivage optionnel des devis acceptés/convertis n'est pas activé dans ce lot.
- Il n'existe pas encore de politique de rétention ou de signature électronique qualifiée.
