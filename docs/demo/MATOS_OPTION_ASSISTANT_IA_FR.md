# Option — « Assistant IA commercial » (module complémentaire)

**Statut : non inclus dans l'offre initiale MATOS.**
Le module est désactivé et invisible dans l'application livrée. Il peut être proposé
ultérieurement, comme **package optionnel**, si le besoin est confirmé.

Ce document sert à en parler honnêtement, sans rien survendre.

---

## 1. Ce que c'est

Une aide à la **saisie** des devis. On colle la demande d'un client (WhatsApp, e-mail,
téléphone) et l'assistant :

- reformule la demande ;
- reconnaît le nom du client s'il est mentionné ;
- retrouve les produits correspondants dans **votre** catalogue ;
- vérifie **votre** stock ;
- prépare un **brouillon de devis**.

---

## 2. Ce que c'est **ne pas**

- ❌ Ce n'est **pas** une intelligence artificielle générative. Aujourd'hui le moteur est
  **déterministe** : les mêmes mots donnent toujours le même résultat.
- ❌ Aucun appel à un service d'IA externe. **Aucune donnée MATOS ne sort de la machine.**
- ❌ Ce n'est **pas** autonome. Il ne décide rien.

---

## 3. Garanties de sécurité (imposées par le serveur, pas par une consigne)

L'assistant ne peut techniquement pas :

| Interdit | |
|---|---|
| Émettre une facture | ✅ impossible |
| Enregistrer un paiement | ✅ impossible |
| Bouger le stock | ✅ impossible |
| Marquer une livraison comme faite | ✅ impossible |
| Supprimer des données | ✅ impossible |
| Envoyer quoi que ce soit au client | ✅ impossible |
| Accéder aux données d'une autre société | ✅ impossible |

Ce qu'il peut faire : créer un **brouillon** de devis, **sans numéro**, qui n'existe pour le
client que si un humain le valide et l'envoie. Chaque action est tracée dans le journal d'audit.

---

## 4. Ce qu'il faut pour que ce soit utile

1. **Un catalogue propre.** Sans références correctes, les suggestions sont approximatives.
2. **Des données de compatibilité.** Aujourd'hui, si un client écrit « filtre Hilux »,
   l'assistant reconnaît « Hilux » comme un **terme de compatibilité** mais **ne peut pas
   prouver** qu'un filtre du catalogue va sur un Hilux : il le signale et demande une
   confirmation humaine. Pour aller plus loin, il faut enrichir le catalogue
   (références constructeur, véhicules compatibles).
3. **Un vocabulaire métier** (synonymes, spécifications) — fourni sous forme de fichier de
   configuration, ajustable par client.

---

## 5. Limites à annoncer

- Suggestions **déterministes**, pas de compréhension du langage naturel.
- **Validation humaine obligatoire**, par conception et de façon définitive.
- Si plusieurs produits correspondent, l'assistant **le dit** et demande de choisir plutôt
  que de décider seul.
- Les quantités non précisées sont mises à 1 **et signalées**.
- La qualité dépend directement de la qualité du catalogue.

---

## 6. Évolution possible (non engagée)

- Réception des demandes WhatsApp directement dans l'application.
- Import Excel/PDF du catalogue et des compatibilités.
- Suggestions de réapprovisionnement.
- Un moteur de langage (LLM) qui proposerait les mêmes actions — **sans jamais obtenir le
  droit d'écrire directement**. Les garanties du §3 resteraient identiques.

---

## 7. Comment le présenter

> « Il existe un module optionnel qui prépare des brouillons de devis à partir d'une demande
> client. Il n'est pas inclus aujourd'hui. Il ne décide rien, il ne facture rien, il n'envoie
> rien : un humain valide toujours. Il devient réellement utile quand le catalogue est propre.
> Nous pouvons vous le montrer séparément, sans engagement. »

**Ne pas** l'inclure dans la démonstration de l'application classique.

Documentation interne : [CAI_ASSISTANT_LOCAL_DEMO_RUNBOOK.md](./CAI_ASSISTANT_LOCAL_DEMO_RUNBOOK.md) ·
[MATOS_CAI_ASSISTANT_DEMO_SCRIPT_FR.md](./MATOS_CAI_ASSISTANT_DEMO_SCRIPT_FR.md)

### Activation (interne uniquement)

Trois verrous indépendants, tous fermés par défaut :

1. `NEXT_PUBLIC_SHOW_AI_ASSISTANT=true` — rend la page et le menu visibles
   (sinon `/admin/assistant-ia` renvoie **404**).
2. `CAI_TOOLS_ENABLED=true` + un jeton de service — ouvre les endpoints de l'API.
3. `featureFlags.aiSalesAssistant = true` pour le tenant — autorise l'assistant pour MATOS.

Aucun de ces verrous n'est activé dans la configuration livrée au client.
