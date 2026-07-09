import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../middleware/error-handler.js";
import { publicRouter } from "./public.routes.js";
import { prisma } from "../../db/prisma.js";

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    tenant: {
      findUnique: vi.fn()
    }
  }
}));

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "test-request" };
    next();
  });
  testApp.use("/api/v1/public", publicRouter);
  testApp.use(errorHandler);
  return testApp;
}

const tenantFixture = {
  id: "tenant-id",
  slug: "matos",
  name: "MATOS",
  primaryDomain: "matosets.com",
  status: "active",
  defaultLocale: "fr-MR",
  defaultCurrency: "MRU",
  timezone: "Africa/Nouakchott",
  createdAt: new Date(),
  updatedAt: new Date(),
  config: null,
  settings: [
    {
      key: "company_profile",
      value: {
        name: "MATOS",
        legal: {
          legalName: "ETS MATOS FOURNITURES",
          tradeName: "MATOS",
          taxIdentifier: "private-tax-id",
          nif: "private-nif"
        },
        contact: {
          email: "contact@matosets.com",
          phones: ["+222 36 30 21 10"],
          whatsapp: "+222 36 30 21 10",
          website: "https://matosets.com",
          addressLine1: "Tevragh Zeina",
          city: "Nouakchott",
          country: "Mauritanie"
        },
        bank: {
          bankName: "Private Bank",
          accountNumber: "000-private"
        }
      }
    },
    {
      key: "branding",
      value: {
        logoPath: "matos/assets/logo-modern-transparent.png",
        faviconPath: "matos/assets/favicon.png",
        primaryColor: "#C0181F",
        secondaryColor: "#1E3A8A",
        accentColor: "#F5D80C",
        textColor: "#1C1917"
      }
    },
    {
      key: "enabled_modules",
      value: {
        modules: ["products", "inventory", "quotations", "settings", "users", "audit"]
      }
    },
    {
      key: "localization",
      value: {
        defaultLocale: "fr-MR",
        enabledLocales: ["fr-MR", "fr"],
        timezone: "Africa/Nouakchott",
        currency: "MRU"
      }
    },
    {
      key: "seo",
      value: {
        title: "MATOS",
        description: "Public description",
        keywords: ["pieces"]
      }
    },
    {
      key: "business_rules",
      value: {
        featureFlags: { aiSalesAssistant: false },
        emailSender: {
          smtpHost: "SMTP_HOST_PLACEHOLDER",
          smtpPasswordEnvVar: "SMTP_PASSWORD"
        }
      }
    }
  ]
};

describe("public tenant config endpoint", () => {
  beforeEach(() => {
    vi.mocked(prisma.tenant.findUnique).mockReset();
  });

  it("returns public-safe MATOS tenant config by code", async () => {
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(tenantFixture as never);

    const response = await request(app()).get("/api/v1/public/tenant-config?tenant=matos").expect(200);

    expect(response.body.data).toMatchObject({
      tenantCode: "matos",
      displayName: "MATOS",
      legalName: "ETS MATOS FOURNITURES",
      logoPath: "/branding/matos/logo-modern-transparent.png",
      contact: {
        email: "contact@matosets.com",
        city: "Nouakchott"
      },
      locales: {
        currency: "MRU"
      },
      featureFlags: {
        aiSalesAssistant: false
      }
    });
  });

  it("redacts private settings, bank data, SMTP placeholders, roles, and permissions", async () => {
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(tenantFixture as never);

    const response = await request(app()).get("/api/v1/public/tenant-config?tenant=matos").expect(200);
    const serialized = JSON.stringify(response.body.data);

    expect(serialized).not.toContain("Private Bank");
    expect(serialized).not.toContain("accountNumber");
    expect(serialized).not.toContain("private-tax-id");
    expect(serialized).not.toContain("private-nif");
    expect(serialized).not.toContain("SMTP_PASSWORD");
    expect(serialized).not.toContain("SMTP_HOST_PLACEHOLDER");
    expect(serialized).not.toContain("emailSender");
    expect(serialized).not.toContain("permissions");
    expect(serialized).not.toContain("roles");
  });
});
