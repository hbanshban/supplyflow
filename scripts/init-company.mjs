#!/usr/bin/env node
/**
 * Initialize (or switch) the active company/tenant for the frontend.
 *
 * Usage:
 *   node scripts/init-company.mjs <tenantCode>     e.g. node scripts/init-company.mjs matos
 *
 * What it does:
 *   1. Reads  configs/<tenantCode>.initial.config.json
 *   2. Sanity-checks required fields (full zod validation happens again in the
 *      web app via @supplyflow/shared companyConfigSchema at build time)
 *   3. Copies configs/<tenantCode>/assets/*  →  apps/web/public/branding/<tenantCode>/
 *   4. Writes  apps/web/src/config/active-company.json (consumed by branding.ts)
 *
 * To onboard a NEW company: copy configs/matos.initial.config.json to
 * configs/<code>.initial.config.json, adjust the data, drop logo/favicon into
 * configs/<code>/assets/, then run this script with <code>.
 * No secrets belong in these files — SMTP passwords etc. stay in env vars.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = (process.argv[2] ?? "").trim();

function die(msg) {
  console.error(`\n✗ ${msg}`);
  process.exit(1);
}

if (!code) die("Usage: node scripts/init-company.mjs <tenantCode>   (e.g. matos)");
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code)) die("tenantCode must be kebab-case.");

const configPath = path.join(root, "configs", `${code}.initial.config.json`);
if (!fs.existsSync(configPath)) die(`Config not found: ${configPath}`);

let config;
try {
  config = JSON.parse(fs.readFileSync(configPath, "utf8"));
} catch (e) {
  die(`Invalid JSON in ${configPath}: ${e.message}`);
}

// Light structural check — the authoritative schema lives in
// packages/shared/src/company-config.schema.ts (zod) and re-validates in the app.
const missing = [
  "tenantCode",
  "tenantName",
  "modules",
  "localization",
  "contact",
  "legal",
  "documentSequences",
  "roles",
].filter((k) => config[k] == null);
if (missing.length) die(`Config missing required fields: ${missing.join(", ")}`);
if (config.tenantCode !== code) die(`tenantCode in file ("${config.tenantCode}") ≠ requested "${code}".`);

// Copy tenant assets → web public dir
const assetsSrc = path.join(root, "configs", code, "assets");
const assetsDst = path.join(root, "apps", "web", "public", "branding", code);
let copied = 0;
if (fs.existsSync(assetsSrc)) {
  fs.mkdirSync(assetsDst, { recursive: true });
  for (const f of fs.readdirSync(assetsSrc)) {
    fs.copyFileSync(path.join(assetsSrc, f), path.join(assetsDst, f));
    copied++;
  }
} else {
  console.warn(`! No assets folder at ${assetsSrc} — logo/favicon will fall back to defaults.`);
}

// Verify referenced branding assets actually exist in the copied folder
for (const key of ["logoPath", "faviconPath"]) {
  const rel = config.branding?.[key];
  if (rel) {
    const base = path.basename(rel);
    if (!fs.existsSync(path.join(assetsDst, base))) {
      console.warn(`! branding.${key} = "${rel}" but ${base} not found in ${assetsDst}`);
    }
  }
}

// Write the active company snapshot for the frontend
const activePath = path.join(root, "apps", "web", "src", "config", "active-company.json");
fs.writeFileSync(activePath, JSON.stringify(config, null, 2) + "\n");

console.log(`✓ Active company: ${config.tenantName} (${code})`);
console.log(`✓ ${copied} asset file(s) → apps/web/public/branding/${code}/`);
console.log(`✓ Wrote apps/web/src/config/active-company.json`);
console.log(`\nNext: npm run build:web  (or npm run dev) — branding.ts re-validates the config with zod.`);
