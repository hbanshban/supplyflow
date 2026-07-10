#!/usr/bin/env node
/**
 * Upserts a tenant's search vocabulary into company_settings["search_vocabulary"].
 *
 *   npm run cai:load-vocabulary -- --tenant matos
 *   npm run cai:load-vocabulary -- --tenant matos --file configs/matos/search-vocabulary.json
 *
 * Idempotent: re-running overwrites the same row. Additive to the tenant bootstrap —
 * it does not touch any other setting. Contains no secrets.
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

const workspaceRoot = path.resolve(process.cwd(), "../..");
for (const p of [path.join(workspaceRoot, ".env.example"), path.join(workspaceRoot, ".env")]) {
  if (fs.existsSync(p)) dotenv.config({ path: p, override: true });
}

const args = process.argv.slice(2);
const argOf = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const tenantCode = argOf("tenant");
if (!tenantCode) {
  console.error("Usage: node scripts/load-vocabulary.mjs --tenant <code> [--file <path>]");
  process.exit(1);
}

const relFile = argOf("file") ?? path.join("configs", tenantCode, "search-vocabulary.json");
const file = path.isAbsolute(relFile) ? relFile : path.join(workspaceRoot, relFile);
if (!fs.existsSync(file)) {
  console.error(`✗ Vocabulary file not found: ${file}`);
  process.exit(1);
}

const vocabulary = JSON.parse(fs.readFileSync(file, "utf8"));
delete vocabulary._comment;

const prisma = new PrismaClient();
try {
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantCode } });
  if (!tenant) {
    console.error(`✗ Tenant "${tenantCode}" not found. Run tenant:bootstrap first.`);
    process.exit(1);
  }

  await prisma.companySetting.upsert({
    where: { tenantId_key: { tenantId: tenant.id, key: "search_vocabulary" } },
    create: { tenantId: tenant.id, key: "search_vocabulary", value: vocabulary },
    update: { value: vocabulary, deletedAt: null },
  });

  console.log(`✓ search_vocabulary loaded for tenant "${tenantCode}"`);
  console.log(
    `  productTerms=${vocabulary.productTerms?.length ?? 0}` +
      ` compatibilityTerms=${vocabulary.compatibilityTerms?.length ?? 0}` +
      ` specificationTerms=${vocabulary.specificationTerms?.length ?? 0}`,
  );
} finally {
  await prisma.$disconnect();
}
