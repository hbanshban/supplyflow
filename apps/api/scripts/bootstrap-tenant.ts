import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import {
  companyConfigSchema,
  type CompanyConfig
} from "../../../packages/shared/src/company-config.schema.ts";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(scriptDir, "../../..");

dotenv.config({ path: path.join(repoRoot, ".env.example") });
dotenv.config({ path: path.join(repoRoot, ".env"), override: true });
dotenv.config({ path: path.join(apiRoot, ".env"), override: true });

type CliArgs = {
  configPath?: string;
  dryRun: boolean;
};

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { dryRun: false };

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];

    if (current === "--dry-run") {
      args.dryRun = true;
      continue;
    }

    if (current === "--config") {
      args.configPath = argv[index + 1];
      index += 1;
      continue;
    }

    if (current.startsWith("--config=")) {
      args.configPath = current.slice("--config=".length);
      continue;
    }
  }

  return args;
}

function resolveConfigPath(configPath: string) {
  if (path.isAbsolute(configPath)) {
    return configPath;
  }

  return path.resolve(repoRoot, configPath);
}

function readConfig(configPath: string): unknown {
  const raw = fs.readFileSync(configPath, "utf8");
  return JSON.parse(raw);
}

function resolveAssetPath(configPath: string, assetPath?: string) {
  if (!assetPath) {
    return undefined;
  }

  const candidates = [
    path.resolve(repoRoot, "configs", assetPath),
    path.resolve(path.dirname(configPath), assetPath),
    path.resolve(repoRoot, assetPath)
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

function validateAssets(configPath: string, config: CompanyConfig) {
  const checks = [
    { key: "branding.logoPath", value: config.branding.logoPath },
    { key: "branding.faviconPath", value: config.branding.faviconPath }
  ];

  const missing = checks
    .filter((check) => check.value && !resolveAssetPath(configPath, check.value))
    .map((check) => `${check.key}: ${check.value}`);

  if (missing.length > 0) {
    throw new Error(`Configured asset(s) not found: ${missing.join(", ")}`);
  }
}

function inferPermission(code: string) {
  const [module = "general", action = "access"] = code.split(".");
  return { module, action };
}

function getPermissionCatalog(config: CompanyConfig) {
  const byCode = new Map<string, { code: string; module: string; action: string; description?: string }>();

  for (const permission of config.permissions) {
    const inferred = inferPermission(permission.code);
    byCode.set(permission.code, {
      code: permission.code,
      module: permission.module ?? inferred.module,
      action: permission.action ?? inferred.action,
      description: permission.description
    });
  }

  for (const role of config.roles) {
    for (const code of role.permissions) {
      if (!byCode.has(code)) {
        const inferred = inferPermission(code);
        byCode.set(code, {
          code,
          module: inferred.module,
          action: inferred.action
        });
      }
    }
  }

  return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));
}

function currentPeriodKey(resetPolicy: string) {
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");

  if (resetPolicy === "monthly") {
    return `${year}-${month}`;
  }

  if (resetPolicy === "never") {
    return "default";
  }

  return year;
}

function toJsonValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function envValue(key: string) {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
}

function bootstrapAdminEnv() {
  const email = envValue("TENANT_BOOTSTRAP_ADMIN_EMAIL") ?? envValue("SEED_ADMIN_EMAIL");
  const password = envValue("TENANT_BOOTSTRAP_ADMIN_PASSWORD") ?? envValue("SEED_ADMIN_PASSWORD");
  const name = envValue("TENANT_BOOTSTRAP_ADMIN_NAME") ?? envValue("SEED_ADMIN_NAME") ?? "SupplyFlow Admin";

  return {
    email,
    password,
    name,
    shouldCreate: Boolean(email && password) && password !== "change-me-in-local-env"
  };
}

function buildTenantConfig(config: CompanyConfig, configPath: string) {
  const logoResolvedPath = resolveAssetPath(configPath, config.branding.logoPath);
  const faviconResolvedPath = resolveAssetPath(configPath, config.branding.faviconPath);

  return {
    source: {
      configPath: path.relative(repoRoot, configPath).replaceAll("\\", "/"),
      bootstrappedAt: new Date().toISOString()
    },
    modules: config.modules,
    branding: {
      ...config.branding,
      logoResolvedPath: logoResolvedPath ? path.relative(repoRoot, logoResolvedPath).replaceAll("\\", "/") : undefined,
      faviconResolvedPath: faviconResolvedPath
        ? path.relative(repoRoot, faviconResolvedPath).replaceAll("\\", "/")
        : undefined
    },
    localization: config.localization,
    seo: config.seo,
    documentSequences: config.documentSequences
  };
}

function settingPayloads(config: CompanyConfig, configPath: string) {
  const tenantConfig = buildTenantConfig(config, configPath);

  return [
    {
      key: "company_profile",
      value: {
        name: config.tenantName,
        legal: config.legal,
        contact: config.contact,
        bank: config.bank
      }
    },
    {
      key: "enabled_modules",
      value: {
        modules: config.modules
      }
    },
    {
      key: "branding",
      value: tenantConfig.branding
    },
    {
      key: "localization",
      value: config.localization
    },
    {
      key: "seo",
      value: config.seo
    },
    {
      key: "document_numbering",
      value: {
        sequences: config.documentSequences
      }
    },
    {
      key: "bootstrap",
      value: {
        source: tenantConfig.source,
        settings: config.settings
      }
    },
    {
      key: "business_rules",
      value: config.settings
    }
  ];
}

async function bootstrap(config: CompanyConfig, configPath: string) {
  const prisma = new PrismaClient();

  try {
    const adminEnv = bootstrapAdminEnv();

    const permissionCatalog = getPermissionCatalog(config);
    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.upsert({
        where: { slug: config.tenantCode },
        update: {
          name: config.tenantName,
          primaryDomain: config.primaryDomain,
          status: config.status,
          defaultLocale: config.localization.defaultLocale,
          defaultCurrency: config.localization.currency,
          timezone: config.localization.timezone,
          config: toJsonValue(buildTenantConfig(config, configPath))
        },
        create: {
          name: config.tenantName,
          slug: config.tenantCode,
          primaryDomain: config.primaryDomain,
          status: config.status,
          defaultLocale: config.localization.defaultLocale,
          defaultCurrency: config.localization.currency,
          timezone: config.localization.timezone,
          config: toJsonValue(buildTenantConfig(config, configPath))
        }
      });

      for (const setting of settingPayloads(config, configPath)) {
        await tx.companySetting.upsert({
          where: {
            tenantId_key: {
              tenantId: tenant.id,
              key: setting.key
            }
          },
          update: {
            value: toJsonValue(setting.value),
            deletedAt: null
          },
          create: {
            tenantId: tenant.id,
            key: setting.key,
            value: toJsonValue(setting.value)
          }
        });
      }

      const permissionIds = new Map<string, string>();
      for (const permission of permissionCatalog) {
        const record = await tx.permission.upsert({
          where: { code: permission.code },
          update: {
            module: permission.module,
            action: permission.action,
            description: permission.description
          },
          create: {
            code: permission.code,
            module: permission.module,
            action: permission.action,
            description: permission.description
          }
        });
        permissionIds.set(permission.code, record.id);
      }

      const roleIds = new Map<string, string>();
      for (const roleConfig of config.roles) {
        const role = await tx.role.upsert({
          where: {
            tenantId_slug: {
              tenantId: tenant.id,
              slug: roleConfig.slug
            }
          },
          update: {
            name: roleConfig.name,
            description: roleConfig.description,
            isSystem: roleConfig.isSystem,
            status: "active",
            deletedAt: null
          },
          create: {
            tenantId: tenant.id,
            name: roleConfig.name,
            slug: roleConfig.slug,
            description: roleConfig.description,
            isSystem: roleConfig.isSystem,
            status: "active"
          }
        });
        roleIds.set(roleConfig.slug, role.id);

        await tx.rolePermission.deleteMany({
          where: {
            tenantId: tenant.id,
            roleId: role.id
          }
        });

        for (const code of roleConfig.permissions) {
          const permissionId = permissionIds.get(code);
          if (!permissionId) {
            throw new Error(`Permission ${code} was not created.`);
          }

          await tx.rolePermission.create({
            data: {
              tenantId: tenant.id,
              roleId: role.id,
              permissionId
            }
          });
        }
      }

      for (const sequence of config.documentSequences) {
        const periodKey = sequence.periodKey ?? currentPeriodKey(sequence.resetPolicy);
        await tx.documentSequence.upsert({
          where: {
            tenantId_documentType_periodKey: {
              tenantId: tenant.id,
              documentType: sequence.documentType,
              periodKey
            }
          },
          update: {
            prefix: sequence.prefix,
            pattern: sequence.pattern,
            resetPolicy: sequence.resetPolicy,
            status: "active"
          },
          create: {
            tenantId: tenant.id,
            documentType: sequence.documentType,
            prefix: sequence.prefix,
            pattern: sequence.pattern,
            resetPolicy: sequence.resetPolicy,
            periodKey,
            currentValue: sequence.startAt
          }
        });
      }

      let adminUserId: string | undefined;
      if (adminEnv.shouldCreate && adminEnv.email && adminEnv.password) {
        const passwordHash = await bcrypt.hash(adminEnv.password, 10);
        const admin = await tx.user.upsert({
          where: { email: adminEnv.email.toLowerCase() },
          update: {
            fullName: adminEnv.name,
            passwordHash,
            status: "active",
            deletedAt: null
          },
          create: {
            email: adminEnv.email.toLowerCase(),
            fullName: adminEnv.name,
            passwordHash,
            status: "active"
          }
        });
        adminUserId = admin.id;

        const superAdminRoleId = roleIds.get("super-admin") ?? roleIds.values().next().value;
        if (superAdminRoleId) {
          await tx.userRole.upsert({
            where: {
              tenantId_userId_roleId: {
                tenantId: tenant.id,
                userId: admin.id,
                roleId: superAdminRoleId
              }
            },
            update: {},
            create: {
              tenantId: tenant.id,
              userId: admin.id,
              roleId: superAdminRoleId
            }
          });
        }
      }

      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          actorUserId: adminUserId,
          action: "tenant.bootstrapped",
          entityType: "tenant",
          entityId: tenant.id,
          metadata: {
            configPath: path.relative(repoRoot, configPath).replaceAll("\\", "/"),
            dryRun: false,
            modules: config.modules,
            roleCount: config.roles.length,
            permissionCount: permissionCatalog.length,
            adminCreatedOrUpdated: Boolean(adminUserId)
          }
        }
      });

      return {
        tenantId: tenant.id,
        tenantCode: tenant.slug,
        settingsCount: settingPayloads(config, configPath).length,
        permissionCount: permissionCatalog.length,
        roleCount: config.roles.length,
        sequenceCount: config.documentSequences.length,
        adminCreatedOrUpdated: Boolean(adminUserId)
      };
    });

    if ((adminEnv.email || adminEnv.password) && !adminEnv.shouldCreate) {
      console.warn(
        "Admin user was skipped. Set TENANT_BOOTSTRAP_ADMIN_EMAIL and TENANT_BOOTSTRAP_ADMIN_PASSWORD with a non-example password to create/update it."
      );
    }

    return result;
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.configPath) {
    throw new Error("Missing --config. Example: npm run tenant:bootstrap -- --config configs/matos.initial.config.json");
  }

  const configPath = resolveConfigPath(args.configPath);
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found: ${configPath}`);
  }

  const parsed = companyConfigSchema.safeParse(readConfig(configPath));
  if (!parsed.success) {
    console.error(parsed.error.format());
    throw new Error("Company config validation failed.");
  }

  validateAssets(configPath, parsed.data);
  const permissionCatalog = getPermissionCatalog(parsed.data);

  if (args.dryRun) {
    console.log("SupplyFlow tenant bootstrap dry run");
    console.log({
      configPath: path.relative(repoRoot, configPath).replaceAll("\\", "/"),
      tenantCode: parsed.data.tenantCode,
      tenantName: parsed.data.tenantName,
      modules: parsed.data.modules,
      roles: parsed.data.roles.map((role) => role.name),
      permissionCount: permissionCatalog.length,
      documentSequences: parsed.data.documentSequences.map((sequence) => sequence.documentType),
      logoPath: parsed.data.branding.logoPath,
      adminReady: bootstrapAdminEnv().shouldCreate
    });
    return;
  }

  const result = await bootstrap(parsed.data, configPath);
  console.log("SupplyFlow tenant bootstrap complete");
  console.log(result);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
