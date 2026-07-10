# Runbook — démo locale de l'Assistant IA commercial

Tout se passe en local. Aucun déploiement, aucune donnée qui sort de la machine.

Contexte : [CAI_TOOLS_AUTH.md](../CAI_TOOLS_AUTH.md) ·
[CAI_SEARCH_VOCABULARY.md](../CAI_SEARCH_VOCABULARY.md) ·
[script client](./MATOS_CAI_ASSISTANT_DEMO_SCRIPT_FR.md)

---

## 1. Base de données

```bash
docker info                                                   # le moteur doit tourner
docker compose -f infra/docker/docker-compose.yml up -d postgres
docker compose -f infra/docker/docker-compose.yml ps          # supplyflow-postgres = healthy
```

## 2. Schéma

```bash
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate      # si aucun dossier migrations : voir Dépannage
```

## 3. Tenant MATOS (idempotent)

```bash
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

⚠️ Le bootstrap **remet le drapeau de l'assistant à `false`** (valeur du fichier de
config). Il faut donc le réactiver après (étape 5).

## 4. Vocabulaire de recherche (données du tenant)

```bash
npm run cai:load-vocabulary -- --tenant matos
# ✓ search_vocabulary loaded ... productTerms=10 compatibilityTerms=10 specificationTerms=5
```

Sans cette étape, l'assistant fonctionne quand même (vocabulaire déduit du catalogue),
mais **ne détectera ni « Hilux » ni « 12V »**.

## 5. Activer l'assistant — uniquement pour la démo locale

**a) Drapeau du tenant** (en base ; le fichier de config reste à `false`) :

```bash
docker exec supplyflow-postgres psql -U supplyflow -d supplyflow -c \
  "UPDATE company_settings SET value = jsonb_set(value,'{featureFlags,aiSalesAssistant}','true') WHERE key='business_rules';"
```

**b) Portail de service** dans `.env` à la racine (jamais commité) :

```dotenv
CAI_TOOLS_ENABLED=true
CAI_TOOLS_REQUIRE_TOKEN=true
CAI_TOOLS_SERVICE_TOKEN=<générer: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
CAI_TOOLS_LOCAL_DEMO_BYPASS=false
```

*Variante la plus rapide (hors production uniquement)* : `CAI_TOOLS_LOCAL_DEMO_BYPASS=true`
et laisser le token vide.

**c) Proxy admin** dans `apps/web/.env.local` (jamais commité) — **indispensable** :

```dotenv
SUPPLYFLOW_API_BASE_URL=http://localhost:4000/api/v1
CAI_TOOLS_SERVICE_TOKEN=<le même token>
```

> Next.js lit ses variables depuis `apps/web/`, **pas** depuis la racine du monorepo.
> Sans ce fichier, le proxy retombe silencieusement sur `http://localhost:4000/api/v1`
> et peut viser une **autre** instance d'API.

## 6. Démarrer les services

```bash
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:3000
curl http://localhost:4000/health          # {"status":"ok"}
```

## 7. Faire la démo

Ouvrir **http://localhost:3000/admin/assistant-ia**, cliquer
« Exemple de démonstration », ou coller :

```
Préparer un devis pour filtre Hilux et batterie 12V pour le client Ahmed
```

Sortie attendue : voir le [script client](./MATOS_CAI_ASSISTANT_DEMO_SCRIPT_FR.md#3-déroulé-technique).

## 8. Tester l'API directement (facultatif)

PowerShell :

```powershell
$h = @{ "content-type" = "application/json"; "authorization" = "Bearer $env:CAI_TOOLS_SERVICE_TOKEN" }
$b = '{"tenantCode":"matos","text":"Préparer un devis pour filtre Hilux et batterie 12V pour le client Ahmed"}'
Invoke-RestMethod -Method Post -Uri "http://localhost:4000/api/v1/cai/sales-assistant/draft-quotation" -Headers $h -Body $b | ConvertTo-Json -Depth 6
```

curl :

```bash
curl -s -X POST http://localhost:4000/api/v1/cai/sales-assistant/draft-quotation \
  -H "content-type: application/json" \
  -H "authorization: Bearer $CAI_TOOLS_SERVICE_TOKEN" \
  -d '{"tenantCode":"matos","text":"filtre Hilux et batterie 12V pour le client Ahmed"}'
```

## 9. Vérifier les garanties de sécurité (à faire devant le client si demandé)

```bash
docker exec supplyflow-postgres psql -U supplyflow -d supplyflow -c \
  "SELECT status, quotation_number, total_amount FROM quotations ORDER BY created_at DESC LIMIT 1;"
# -> draft | (vide) | 11000.00

docker exec supplyflow-postgres psql -U supplyflow -d supplyflow -c \
  "SELECT 'invoices='||count(*) FROM invoices UNION ALL SELECT 'stock_movements='||count(*) FROM stock_movements;"
# -> inchangés avant/après la démo

docker exec supplyflow-postgres psql -U supplyflow -d supplyflow -c \
  "SELECT action, metadata->>'source' FROM audit_logs WHERE action LIKE 'cai.%' ORDER BY created_at DESC LIMIT 1;"
# -> cai.tool.createQuotationDraft | admin
```

## 10. Désactiver après la démo

```bash
docker exec supplyflow-postgres psql -U supplyflow -d supplyflow -c \
  "UPDATE company_settings SET value = jsonb_set(value,'{featureFlags,aiSalesAssistant}','false') WHERE key='business_rules';"
```

Dans `.env` : `CAI_TOOLS_ENABLED=false`. Puis :

```bash
docker compose -f infra/docker/docker-compose.yml stop postgres   # facultatif
```

---

## Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `Docker: NOT RUNNING` | moteur Docker arrêté | Lancer Docker Desktop, attendre « Engine running », vérifier `docker info` |
| `403 feature_disabled` | `CAI_TOOLS_ENABLED=false` **ou** drapeau tenant à `false` | Étape 5a **et** 5b. Le bootstrap remet le drapeau à `false`. |
| `401 unauthorized` | token absent/invalide, ou requis mais non configuré | Étape 5b ; ou `CAI_TOOLS_LOCAL_DEMO_BYPASS=true` hors production |
| La page affiche un encadré rouge « Jeton de service manquant » | l'API refuse le proxy | Vérifier `CAI_TOOLS_SERVICE_TOKEN` **identique** dans `.env` et `apps/web/.env.local` |
| Résultat sans « Hilux » ni « 12V » | vocabulaire non chargé, **ou** le proxy vise une autre API | Étape 4 ; vérifier `SUPPLYFLOW_API_BASE_URL` dans `apps/web/.env.local` |
| Aucun produit trouvé | catalogue vide, ou mots hors vocabulaire | `npm run tenant:bootstrap` ; enrichir `configs/matos/search-vocabulary.json` |
| `prisma migrate dev` reste bloqué | pas de dossier `migrations/` → invite interactive | `cd apps/api && node scripts/run-prisma.mjs migrate dev --name init` |
| `P1002 ... advisory lock` | un `prisma` tué a laissé un verrou | Tuer les processus `prisma` restants, relancer |
| `EADDRINUSE :4000` | une API tourne déjà | L'arrêter, ou `PORT=4100` **dans `.env`** (le shell est écrasé par dotenv `override`) |
| `does not provide an export named …` | valeur importée depuis `@supplyflow/shared` (paquet TS non-ESM) | N'importer que des **types** depuis `shared` ; garder les valeurs runtime dans l'API |
