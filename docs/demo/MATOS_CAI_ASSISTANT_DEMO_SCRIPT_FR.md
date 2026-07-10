# Démonstration client — Assistant IA commercial (MATOS)

Durée : ~10 minutes. Public : direction MATOS.
Objectif : montrer un **assistant qui prépare un brouillon de devis**, jamais qui décide.

> Règle d'or de cette démo : **ne rien survendre.** Ce qui est montré fonctionne
> réellement, en local, sur la vraie base de données. Ce qui n'existe pas encore est
> annoncé comme tel.

---

## 1. Ce qu'il faut dire (script)

**Ouverture**

> « Voici l'assistant commercial de SupplyFlow. Un client vous envoie une demande —
> par WhatsApp, par téléphone, par e-mail. Vous la collez ici. L'assistant lit la
> demande, retrouve les produits dans **votre** catalogue, vérifie **votre** stock,
> et prépare un **brouillon de devis**. »

**Insister immédiatement sur la limite**

> « L'assistant ne fait que préparer. Il n'envoie rien au client. Il n'émet aucune
> facture. Il ne bouge aucun stock. Le devis reste un brouillon, **sans numéro**,
> tant qu'un humain ne l'a pas validé. C'est un choix de conception, pas une
> limitation temporaire. »

**Lancer l'exemple** (bouton « Exemple de démonstration ») puis commenter l'écran :

> « Il a compris la demande. Il a détecté le client : Ahmed. Il propose un filtre et
> une batterie 12V de votre catalogue, avec vos prix. »

**Le point le plus important — l'honnêteté de l'outil**

> « Regardez ici : il vous dit ce qu'il **ne sait pas**.
> — « Hilux » est reconnu comme un terme de **compatibilité**, pas comme un produit.
>   Votre catalogue ne contient pas encore l'information « ce filtre va sur un Hilux »,
>   donc l'assistant refuse de l'affirmer et demande une confirmation humaine.
> — « 12V » est reconnu comme une **spécification**, pas comme une quantité.
> — Plusieurs filtres correspondent : il vous demande de choisir la référence.
> — Le client Ahmed n'est pas dans la base : il propose de le créer, il ne le crée pas. »

**Fermeture**

> « L'assistant fait gagner du temps sur la saisie. Il ne prend aucune décision
> commerciale. La responsabilité reste entièrement chez vous. »

---

## 2. Ce qu'il ne faut PAS promettre

- ❌ « C'est de l'intelligence artificielle qui comprend tout. »
  → C'est un moteur **déterministe** : mêmes mots, même résultat. Aucun modèle de langage.
- ❌ « Il enverra les devis automatiquement. »
  → Non, et ce n'est pas prévu sans validation humaine explicite.
- ❌ « Il connaît la compatibilité des pièces. »
  → Non. Il **détecte** le mot « Hilux » et demande confirmation. La compatibilité réelle
  nécessite d'enrichir le catalogue MATOS.
- ❌ « Il lit WhatsApp tout seul. »
  → Pas encore. Aujourd'hui, on colle le texte.
- ❌ Ne pas montrer de chiffres de gain de temps non mesurés.

---

## 3. Déroulé technique

**URL locale** : `http://localhost:3000/admin/assistant-ia`
(page « Assistant IA commercial » dans le menu Général)

**Entrée exacte à utiliser** :

```
Préparer un devis pour filtre Hilux et batterie 12V pour le client Ahmed
```

**Sortie attendue** (données de démonstration MATOS) :

| Section | Contenu |
|---|---|
| Demande comprise | le texte normalisé |
| Client détecté | **Ahmed** |
| Produits suggérés | **Filtre a gasoil separateur d'eau** · **Batterie 12V 180Ah poids lourd** |
| Compatibilités / spécifications | `Compatibilité : hilux (non vérifiée)` · `tension : 12v` |
| Informations manquantes | quantités non précisées · plusieurs produits correspondent (FIL-G-1044, FIL-H-2205) · terme de compatibilité détecté · référence compatible manquante |
| Brouillon de devis | 2 lignes, total **11 000 MRU**, **n° non attribué**, statut `brouillon` |
| Avertissement | « L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi. » |

Badges affichés en permanence : **Brouillon uniquement · Validation humaine requise ·
Aucun envoi automatique · Aucun mouvement de stock**.

---

## 4. Explication de la sécurité (à dire simplement)

> « Techniquement, l'assistant n'a pas le droit d'écrire ailleurs que dans un brouillon
> de devis. Il ne peut pas créer de facture, pas bouger le stock, pas supprimer, pas
> envoyer. Ce n'est pas une consigne qu'on lui donne — c'est le serveur qui refuse. »

Points vérifiables si la direction le demande :
- le devis créé est en statut `brouillon` et **sans numéro** ;
- avant/après la démo : **aucune facture** et **aucun mouvement de stock** créés ;
- chaque action est **tracée** (journal d'audit) avec sa source ;
- l'assistant est **désactivé par défaut** ; il faut l'activer explicitement.

---

## 5. Limites, à annoncer clairement

1. **Déterministe pour l'instant** — pas de modèle de langage, pas d'IA externe.
   Aucune donnée MATOS ne sort de la machine.
2. **Validation humaine obligatoire** — par conception, définitivement.
3. **La compatibilité produit nécessite le vrai catalogue MATOS.**
   Tant que les références n'indiquent pas « compatible Hilux », l'assistant ne peut
   que signaler le terme et demander confirmation.
4. **Le vocabulaire est configurable par client** (`configs/matos/search-vocabulary.json`) —
   plus le catalogue et le vocabulaire sont riches, meilleures sont les suggestions.
5. Les données affichées en démo sont des **données de démonstration**, pas le stock réel.

---

## 6. Évolutions possibles (présenter comme des options, pas des engagements)

- **Réception WhatsApp** : la demande arrive directement dans la boîte de réception,
  sans copier-coller.
- **Import Excel / PDF** du catalogue et des listes de prix, avec compatibilités.
- **Suggestions de réapprovisionnement** à partir du stock bas et de l'historique.
- **Planificateur CAI/LLM** : un modèle de langage proposerait les mêmes appels d'outils,
  sans jamais gagner le droit d'écrire directement. Les garanties de sécurité restent
  identiques.

Chaque étape reste soumise à la même règle : **l'assistant propose, un humain dispose.**
