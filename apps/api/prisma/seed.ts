import "dotenv/config";
import bcrypt from "bcryptjs";

let prisma: any;
const dryRun = process.argv.includes("--dry-run");

const permissions = [
  "tenants.read",
  "tenants.write",
  "settings.read",
  "settings.manage",
  "users.read",
  "users.write",
  "roles.read",
  "roles.write",
  "customers.read",
  "customers.write",
  "suppliers.read",
  "suppliers.write",
  "products.read",
  "products.write",
  "stock.read",
  "stock.manage",
  "stock.adjust",
  "quotations.read",
  "quotations.write",
  "quotations.send",
  "invoices.read",
  "invoices.write",
  "delivery_notes.read",
  "delivery_notes.write",
  "purchase_orders.read",
  "purchase_orders.write",
  "rentals.read",
  "rentals.manage",
  "attachments.read",
  "attachments.write",
  "audit.read"
];

const roleDefinitions = [
  {
    name: "Super Admin",
    slug: "super-admin",
    permissions
  },
  {
    name: "Manager",
    slug: "manager",
    permissions: permissions.filter((code) => !["tenants.write"].includes(code))
  },
  {
    name: "Comptable",
    slug: "comptable",
    permissions: [
      "settings.read",
      "customers.read",
      "products.read",
      "stock.read",
      "quotations.read",
      "invoices.read",
      "invoices.write",
      "delivery_notes.read",
      "purchase_orders.read",
      "audit.read"
    ]
  },
  {
    name: "Responsable Magasin",
    slug: "responsable-magasin",
    permissions: [
      "products.read",
      "products.write",
      "stock.read",
      "stock.manage",
      "stock.adjust",
      "suppliers.read",
      "purchase_orders.read",
      "purchase_orders.write",
      "delivery_notes.read"
    ]
  },
  {
    name: "Agent Commercial",
    slug: "agent-commercial",
    permissions: [
      "customers.read",
      "customers.write",
      "products.read",
      "stock.read",
      "quotations.read",
      "quotations.write",
      "quotations.send",
      "invoices.read",
      "delivery_notes.read"
    ]
  }
];

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@supplyflow.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (dryRun) {
    console.log("SupplyFlow seed dry run");
    console.log({
      tenant: "MATOS",
      roles: roleDefinitions.map((role) => role.name),
      permissionCount: permissions.length,
      adminEmail,
      sampleData: ["categories", "products", "stock location", "document sequences"]
    });
    return;
  }

  const { PrismaClient } = await import("@prisma/client");
  prisma = new PrismaClient();

  if (!adminPassword || adminPassword === "change-me-in-local-env") {
    console.warn(
      "SEED_ADMIN_PASSWORD is missing or still set to the example value. Use a local-only password in .env before relying on this user."
    );
  }

  const tenant = await prisma.tenant.upsert({
    where: { slug: "matos" },
    update: {
      name: "MATOS",
      primaryDomain: "matosets.com",
      status: "active",
      defaultLocale: "fr-MR",
      defaultCurrency: "MRU",
      timezone: "Africa/Nouakchott"
    },
    create: {
      name: "MATOS",
      slug: "matos",
      primaryDomain: "matosets.com",
      status: "active",
      defaultLocale: "fr-MR",
      defaultCurrency: "MRU",
      timezone: "Africa/Nouakchott",
      config: {
        productName: "SupplyFlow",
        enabledModules: [
          "customers",
          "suppliers",
          "products",
          "inventory",
          "quotations",
          "invoices",
          "delivery_notes",
          "purchase_orders",
          "rentals",
          "attachments"
        ]
      }
    }
  });

  await prisma.companySetting.upsert({
    where: {
      tenantId_key: {
        tenantId: tenant.id,
        key: "company_profile"
      }
    },
    update: {
      value: {
        tradeName: "MATOS",
        website: "matosets.com",
        language: "fr",
        notes: "Development seed profile only"
      }
    },
    create: {
      tenantId: tenant.id,
      key: "company_profile",
      value: {
        tradeName: "MATOS",
        website: "matosets.com",
        language: "fr",
        notes: "Development seed profile only"
      }
    }
  });

  const permissionRecords = new Map<string, string>();
  for (const code of permissions) {
    const [module, action] = code.split(".");
    const permission = await prisma.permission.upsert({
      where: { code },
      update: { module, action },
      create: {
        code,
        module,
        action,
        description: `${module} ${action}`
      }
    });
    permissionRecords.set(code, permission.id);
  }

  const roleRecords = new Map<string, string>();
  for (const roleDefinition of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: {
        tenantId_slug: {
          tenantId: tenant.id,
          slug: roleDefinition.slug
        }
      },
      update: {
        name: roleDefinition.name,
        isSystem: true,
        status: "active"
      },
      create: {
        tenantId: tenant.id,
        name: roleDefinition.name,
        slug: roleDefinition.slug,
        isSystem: true,
        status: "active"
      }
    });

    roleRecords.set(roleDefinition.slug, role.id);

    for (const permissionCode of roleDefinition.permissions) {
      const permissionId = permissionRecords.get(permissionCode);
      if (!permissionId) {
        continue;
      }

      await prisma.rolePermission.upsert({
        where: {
          tenantId_roleId_permissionId: {
            tenantId: tenant.id,
            roleId: role.id,
            permissionId
          }
        },
        update: {},
        create: {
          tenantId: tenant.id,
          roleId: role.id,
          permissionId
        }
      });
    }
  }

  const passwordHash = await bcrypt.hash(adminPassword ?? "development-only-change-me", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: {
      fullName: "SupplyFlow Admin",
      status: "active"
    },
    create: {
      email: adminEmail.toLowerCase(),
      fullName: "SupplyFlow Admin",
      passwordHash,
      status: "active"
    }
  });

  const superAdminRoleId = roleRecords.get("super-admin");
  if (superAdminRoleId) {
    await prisma.userRole.upsert({
      where: {
        tenantId_userId_roleId: {
          tenantId: tenant.id,
          userId: adminUser.id,
          roleId: superAdminRoleId
        }
      },
      update: {},
      create: {
        tenantId: tenant.id,
        userId: adminUser.id,
        roleId: superAdminRoleId
      }
    });
  }

  const sparePartsCategory = await prisma.productCategory.upsert({
    where: {
      tenantId_slug: {
        tenantId: tenant.id,
        slug: "dummy-spare-parts"
      }
    },
    update: { name: "Dummy spare parts", status: "active" },
    create: {
      tenantId: tenant.id,
      name: "Dummy spare parts",
      slug: "dummy-spare-parts",
      description: "Development-only sample category"
    }
  });

  const industrialCategory = await prisma.productCategory.upsert({
    where: {
      tenantId_slug: {
        tenantId: tenant.id,
        slug: "dummy-industrial-parts"
      }
    },
    update: { name: "Dummy industrial parts", status: "active" },
    create: {
      tenantId: tenant.id,
      name: "Dummy industrial parts",
      slug: "dummy-industrial-parts",
      description: "Development-only sample category"
    }
  });

  await prisma.product.upsert({
    where: {
      tenantId_sku: {
        tenantId: tenant.id,
        sku: "DUMMY-FILTER-001"
      }
    },
    update: {
      name: "Dummy oil filter",
      status: "active"
    },
    create: {
      tenantId: tenant.id,
      categoryId: sparePartsCategory.id,
      sku: "DUMMY-FILTER-001",
      name: "Dummy oil filter",
      description: "Sample car part for development",
      productType: "stockable",
      unitOfMeasure: "unit",
      salePrice: 1200,
      costPrice: 800,
      trackStock: true
    }
  });

  await prisma.product.upsert({
    where: {
      tenantId_sku: {
        tenantId: tenant.id,
        sku: "DUMMY-BEARING-001"
      }
    },
    update: {
      name: "Dummy industrial bearing",
      status: "active"
    },
    create: {
      tenantId: tenant.id,
      categoryId: industrialCategory.id,
      sku: "DUMMY-BEARING-001",
      name: "Dummy industrial bearing",
      description: "Sample industrial material for development",
      productType: "stockable",
      unitOfMeasure: "unit",
      salePrice: 3500,
      costPrice: 2500,
      trackStock: true
    }
  });

  await prisma.stockLocation.upsert({
    where: {
      tenantId_code: {
        tenantId: tenant.id,
        code: "MAIN"
      }
    },
    update: {
      name: "Main stock",
      status: "active"
    },
    create: {
      tenantId: tenant.id,
      code: "MAIN",
      name: "Main stock",
      type: "warehouse"
    }
  });

  const sequenceSeeds = [
    { documentType: "quotation" as const, prefix: "DEV", pattern: "DEV-{YYYY}-{SEQ4}" },
    { documentType: "invoice" as const, prefix: "FAC", pattern: "FAC-{YYYY}-{SEQ4}" },
    { documentType: "delivery_note" as const, prefix: "BL", pattern: "BL-{YYYY}-{SEQ4}" },
    { documentType: "purchase_order" as const, prefix: "BC", pattern: "BC-{YYYY}-{SEQ4}" }
  ];
  const periodKey = String(new Date().getUTCFullYear());

  for (const sequence of sequenceSeeds) {
    await prisma.documentSequence.upsert({
      where: {
        tenantId_documentType_periodKey: {
          tenantId: tenant.id,
          documentType: sequence.documentType,
          periodKey
        }
      },
      update: {
        prefix: sequence.prefix,
        pattern: sequence.pattern
      },
      create: {
        tenantId: tenant.id,
        documentType: sequence.documentType,
        prefix: sequence.prefix,
        pattern: sequence.pattern,
        periodKey
      }
    });
  }

  console.log(`Seed complete for tenant ${tenant.name} (${tenant.id}).`);
  console.log(`Development admin email: ${adminUser.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma?.$disconnect();
  });
