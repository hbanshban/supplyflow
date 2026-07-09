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

type TransactionClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

const demoCategories = [
  {
    name: "Filtration",
    slug: "filtration",
    description: "Filtres a huile, gasoil, air et hydrauliques"
  },
  {
    name: "Lubrifiants",
    slug: "lubrifiants",
    description: "Huiles moteur, hydrauliques et graisses industrielles"
  },
  {
    name: "Batteries",
    slug: "batteries",
    description: "Batteries vehicules legers, poids lourds et engins"
  },
  {
    name: "Pneumatiques",
    slug: "pneumatiques",
    description: "Pneus VL, PL, genie civil et manutention"
  },
  {
    name: "Hydraulique",
    slug: "hydraulique",
    description: "Flexibles, raccords, vannes et tubes techniques"
  }
];

const demoProducts = [
  {
    sku: "FIL-H-2205",
    name: "Filtre a huile moteur HD",
    categorySlug: "filtration",
    description: "Filtre a huile haute capacite pour moteurs diesel d'engins.",
    unitOfMeasure: "piece",
    salePrice: 850,
    costPrice: 590,
    reorderPoint: 20,
    demoStockQty: 48
  },
  {
    sku: "FIL-G-1044",
    name: "Filtre a gasoil separateur d'eau",
    categorySlug: "filtration",
    description: "Filtre separateur eau/gasoil pour groupes et camions.",
    unitOfMeasure: "piece",
    salePrice: 1200,
    costPrice: 790,
    reorderPoint: 15,
    demoStockQty: 14
  },
  {
    sku: "LUB-15W40-208",
    name: "Huile moteur 15W-40 (fut 208 L)",
    categorySlug: "lubrifiants",
    description: "Huile moteur diesel toutes marques, fut de 208 litres.",
    unitOfMeasure: "fut",
    salePrice: 38500,
    costPrice: 31000,
    reorderPoint: 5,
    demoStockQty: 12
  },
  {
    sku: "LUB-HYD68-20",
    name: "Huile hydraulique ISO 68 (bidon 20 L)",
    categorySlug: "lubrifiants",
    description: "Fluide hydraulique pour engins TP et presses industrielles.",
    unitOfMeasure: "bidon",
    salePrice: 4200,
    costPrice: 3300,
    reorderPoint: 12,
    demoStockQty: 35
  },
  {
    sku: "BAT-12-180",
    name: "Batterie 12V 180Ah poids lourd",
    categorySlug: "batteries",
    description: "Batterie demarrage renforcee pour camions et engins.",
    unitOfMeasure: "piece",
    salePrice: 9800,
    costPrice: 7600,
    reorderPoint: 8,
    demoStockQty: 16
  },
  {
    sku: "BAT-12-70",
    name: "Batterie 12V 70Ah vehicule leger",
    categorySlug: "batteries",
    description: "Batterie sans entretien pour vehicules legers et pick-up.",
    unitOfMeasure: "piece",
    salePrice: 4500,
    costPrice: 3500,
    reorderPoint: 10,
    demoStockQty: 28
  },
  {
    sku: "PNE-1200R24",
    name: "Pneu 12.00R24 chantier",
    categorySlug: "pneumatiques",
    description: "Pneu poids lourd usage mixte route/piste.",
    unitOfMeasure: "piece",
    salePrice: 0,
    costPrice: 0,
    reorderPoint: 8,
    demoStockQty: 20
  },
  {
    sku: "PNE-1775-25",
    name: "Pneu 17.5-25 chargeuse",
    categorySlug: "pneumatiques",
    description: "Pneu genie civil pour chargeuses sur pneus.",
    unitOfMeasure: "piece",
    salePrice: 0,
    costPrice: 0,
    reorderPoint: 4,
    demoStockQty: 8
  },
  {
    sku: "HYD-FLX-12",
    name: "Flexible hydraulique 1/2 pouce au metre",
    categorySlug: "hydraulique",
    description: "Flexible 2 tresses acier, serti sur mesure a l'atelier.",
    unitOfMeasure: "metre",
    salePrice: 950,
    costPrice: 650,
    reorderPoint: 100,
    demoStockQty: 240
  },
  {
    sku: "HYD-VNE-DN50",
    name: "Vanne a boisseau DN50",
    categorySlug: "hydraulique",
    description: "Vanne industrielle pour reseaux fluides.",
    unitOfMeasure: "piece",
    salePrice: 3200,
    costPrice: 2350,
    reorderPoint: 6,
    demoStockQty: 18
  }
];

const demoCustomers = [
  {
    customerCode: "CLI-DEMO-001",
    name: "Societe Miniere du Sahel (demo)",
    taxIdentifier: "DEMO-001",
    email: "achats@sms-demo.local",
    phone: "+222 45 00 00 01",
    city: "Zouerat",
    billingAddress: {
      addressLine1: "BP 123",
      city: "Zouerat",
      country: "Mauritanie"
    }
  },
  {
    customerCode: "CLI-DEMO-002",
    name: "BTP Chinguetti Sarl (demo)",
    taxIdentifier: "DEMO-002",
    email: "contact@btpc-demo.local",
    phone: "+222 45 00 00 02",
    city: "Nouakchott",
    billingAddress: {
      addressLine1: "Ilot K 45",
      city: "Nouakchott",
      country: "Mauritanie"
    }
  }
];

const demoSuppliers = [
  {
    supplierCode: "FRS-DEMO-001",
    name: "Global Parts Trading FZE (demo)",
    email: "sales@gpt-demo.local",
    phone: "+971 50 000 0001",
    address: {
      city: "Dubai",
      country: "Emirats Arabes Unis"
    }
  },
  {
    supplierCode: "FRS-DEMO-002",
    name: "Maghreb Lubrifiants SA (demo)",
    email: "ventes@ml-demo.local",
    phone: "+212 600 000 004",
    address: {
      city: "Casablanca",
      country: "Maroc"
    }
  }
];

function lineTotal(quantity: number, unitPrice: number) {
  return quantity * unitPrice;
}

async function seedDemoData(tx: TransactionClient, tenantId: string, currency: string) {
  const categoryIds = new Map<string, string>();
  for (const [index, category] of demoCategories.entries()) {
    const record = await tx.productCategory.upsert({
      where: {
        tenantId_slug: {
          tenantId,
          slug: category.slug
        }
      },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: index + 1,
        status: "active",
        deletedAt: null
      },
      create: {
        tenantId,
        name: category.name,
        slug: category.slug,
        description: category.description,
        sortOrder: index + 1,
        status: "active"
      }
    });
    categoryIds.set(category.slug, record.id);
  }

  const productIds = new Map<string, string>();
  for (const product of demoProducts) {
    const record = await tx.product.upsert({
      where: {
        tenantId_sku: {
          tenantId,
          sku: product.sku
        }
      },
      update: {
        categoryId: categoryIds.get(product.categorySlug),
        name: product.name,
        description: product.description,
        unitOfMeasure: product.unitOfMeasure,
        salePrice: product.salePrice,
        costPrice: product.costPrice,
        reorderPoint: product.reorderPoint,
        metadata: toJsonValue({
          demo: true,
          demoStockQty: product.demoStockQty,
          priceVisibility: product.salePrice > 0 ? "public" : "sur_demande"
        }),
        status: "active",
        deletedAt: null
      },
      create: {
        tenantId,
        categoryId: categoryIds.get(product.categorySlug),
        sku: product.sku,
        name: product.name,
        description: product.description,
        unitOfMeasure: product.unitOfMeasure,
        salePrice: product.salePrice,
        costPrice: product.costPrice,
        reorderPoint: product.reorderPoint,
        metadata: toJsonValue({
          demo: true,
          demoStockQty: product.demoStockQty,
          priceVisibility: product.salePrice > 0 ? "public" : "sur_demande"
        }),
        status: "active"
      }
    });
    productIds.set(product.sku, record.id);
  }

  const location = await tx.stockLocation.upsert({
    where: {
      tenantId_code: {
        tenantId,
        code: "MAIN"
      }
    },
    update: {
      name: "Depot principal MATOS (demo)",
      type: "warehouse",
      status: "active",
      deletedAt: null
    },
    create: {
      tenantId,
      code: "MAIN",
      name: "Depot principal MATOS (demo)",
      type: "warehouse",
      status: "active"
    }
  });

  await tx.stockMovement.deleteMany({
    where: {
      tenantId,
      sourceType: "demo_bootstrap"
    }
  });

  await tx.stockMovement.createMany({
    data: demoProducts.slice(0, 8).map((product) => ({
      tenantId,
      productId: productIds.get(product.sku)!,
      locationId: location.id,
      movementType: "purchase_in",
      quantity: product.demoStockQty,
      unitCost: product.costPrice,
      sourceType: "demo_bootstrap",
      notes: "Stock initial de demonstration"
    }))
  });

  const customerIds = new Map<string, string>();
  for (const customer of demoCustomers) {
    const record = await tx.customer.upsert({
      where: {
        tenantId_customerCode: {
          tenantId,
          customerCode: customer.customerCode
        }
      },
      update: {
        name: customer.name,
        taxIdentifier: customer.taxIdentifier,
        email: customer.email,
        phone: customer.phone,
        billingAddress: toJsonValue(customer.billingAddress),
        shippingAddress: toJsonValue(customer.billingAddress),
        status: "active",
        deletedAt: null
      },
      create: {
        tenantId,
        customerCode: customer.customerCode,
        type: "company",
        name: customer.name,
        taxIdentifier: customer.taxIdentifier,
        email: customer.email,
        phone: customer.phone,
        billingAddress: toJsonValue(customer.billingAddress),
        shippingAddress: toJsonValue(customer.billingAddress),
        status: "active"
      }
    });
    customerIds.set(customer.customerCode, record.id);
  }

  for (const supplier of demoSuppliers) {
    await tx.supplier.upsert({
      where: {
        tenantId_supplierCode: {
          tenantId,
          supplierCode: supplier.supplierCode
        }
      },
      update: {
        name: supplier.name,
        email: supplier.email,
        phone: supplier.phone,
        address: toJsonValue(supplier.address),
        status: "active",
        deletedAt: null
      },
      create: {
        tenantId,
        supplierCode: supplier.supplierCode,
        name: supplier.name,
        email: supplier.email,
        phone: supplier.phone,
        address: toJsonValue(supplier.address),
        status: "active"
      }
    });
  }

  const quotationLines = [
    { sku: "FIL-H-2205", description: "Filtre a huile moteur HD", quantity: 20, unitPrice: 850 },
    { sku: "FIL-G-1044", description: "Filtre a gasoil separateur d'eau", quantity: 20, unitPrice: 1200 },
    { sku: "LUB-15W40-208", description: "Huile moteur 15W-40 (fut 208 L)", quantity: 2, unitPrice: 38500 }
  ];
  const quotationSubtotal = quotationLines.reduce(
    (sum, line) => sum + lineTotal(line.quantity, line.unitPrice),
    0
  );
  const quotation = await tx.quotation.upsert({
    where: {
      tenantId_quotationNumber: {
        tenantId,
        quotationNumber: "DEV-DEMO-0001"
      }
    },
    update: {
      customerId: customerIds.get("CLI-DEMO-001"),
      issueDate: new Date("2026-07-09"),
      validUntil: new Date("2026-08-08"),
      currency,
      subtotalAmount: quotationSubtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: quotationSubtotal,
      terms: "Validite demo 30 jours",
      notes: "Devis de demonstration genere par bootstrap.",
      status: "sent",
      sentAt: new Date("2026-07-09T09:00:00.000Z"),
      deletedAt: null
    },
    create: {
      tenantId,
      quotationNumber: "DEV-DEMO-0001",
      customerId: customerIds.get("CLI-DEMO-001"),
      issueDate: new Date("2026-07-09"),
      validUntil: new Date("2026-08-08"),
      currency,
      subtotalAmount: quotationSubtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: quotationSubtotal,
      terms: "Validite demo 30 jours",
      notes: "Devis de demonstration genere par bootstrap.",
      status: "sent",
      sentAt: new Date("2026-07-09T09:00:00.000Z")
    }
  });

  await tx.quotationItem.deleteMany({
    where: {
      tenantId,
      quotationId: quotation.id
    }
  });
  await tx.quotationItem.createMany({
    data: quotationLines.map((line, index) => ({
      tenantId,
      quotationId: quotation.id,
      productId: productIds.get(line.sku),
      description: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      lineTotal: lineTotal(line.quantity, line.unitPrice),
      sortOrder: index + 1
    }))
  });

  const invoice = await tx.invoice.upsert({
    where: {
      tenantId_invoiceNumber: {
        tenantId,
        invoiceNumber: "FAC-DEMO-0001"
      }
    },
    update: {
      customerId: customerIds.get("CLI-DEMO-001"),
      quotationId: quotation.id,
      issueDate: new Date("2026-07-09"),
      dueDate: new Date("2026-08-08"),
      currency,
      subtotalAmount: quotationSubtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: quotationSubtotal,
      paidAmount: 0,
      balanceDue: quotationSubtotal,
      notes: "Facture de demonstration generee par bootstrap.",
      status: "issued",
      issuedAt: new Date("2026-07-09T10:00:00.000Z"),
      deletedAt: null
    },
    create: {
      tenantId,
      invoiceNumber: "FAC-DEMO-0001",
      customerId: customerIds.get("CLI-DEMO-001"),
      quotationId: quotation.id,
      issueDate: new Date("2026-07-09"),
      dueDate: new Date("2026-08-08"),
      currency,
      subtotalAmount: quotationSubtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: quotationSubtotal,
      paidAmount: 0,
      balanceDue: quotationSubtotal,
      notes: "Facture de demonstration generee par bootstrap.",
      status: "issued",
      issuedAt: new Date("2026-07-09T10:00:00.000Z")
    }
  });

  await tx.invoiceItem.deleteMany({
    where: {
      tenantId,
      invoiceId: invoice.id
    }
  });
  await tx.invoiceItem.createMany({
    data: quotationLines.map((line, index) => ({
      tenantId,
      invoiceId: invoice.id,
      productId: productIds.get(line.sku),
      description: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      lineTotal: lineTotal(line.quantity, line.unitPrice),
      sortOrder: index + 1
    }))
  });

  return {
    categories: demoCategories.length,
    products: demoProducts.length,
    customers: demoCustomers.length,
    suppliers: demoSuppliers.length,
    stockLocations: 1,
    stockMovements: demoProducts.slice(0, 8).length,
    quotations: 1,
    invoices: 1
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
    settings: config.settings,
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

      const demoSeed = await seedDemoData(tx, tenant.id, config.localization.currency);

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
            adminCreatedOrUpdated: Boolean(adminUserId),
            demoSeed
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
        adminCreatedOrUpdated: Boolean(adminUserId),
        demoSeed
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
