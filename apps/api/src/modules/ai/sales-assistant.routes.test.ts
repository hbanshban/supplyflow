import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { aiSalesAssistantRouter } from "./sales-assistant.routes.js";

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    tenant: {
      findFirst: vi.fn()
    }
  }
}));

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "test-request", tenantCode: "matos" };
    next();
  });
  testApp.use("/api/v1/ai/sales-assistant", aiSalesAssistantRouter);
  testApp.use(errorHandler);
  return testApp;
}

function tenantFixture(enabled: boolean) {
  return {
    id: "tenant-id",
    slug: "matos",
    name: "MATOS",
    status: "active",
    settings: [
      {
        key: "business_rules",
        value: {
          featureFlags: {
            aiSalesAssistant: enabled
          }
        }
      }
    ]
  };
}

describe("AI sales assistant placeholder", () => {
  beforeEach(() => {
    vi.mocked(prisma.tenant.findFirst).mockReset();
  });

  it("returns feature_disabled when disabled for the tenant", async () => {
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenantFixture(false) as never);

    const response = await request(app())
      .post("/api/v1/ai/sales-assistant/draft-quotation")
      .send({ text: "20 filtres a huile" })
      .expect(403);

    expect(response.body.error.code).toBe("feature_disabled");
  });

  it("returns a deterministic local draft when enabled", async () => {
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenantFixture(true) as never);

    const response = await request(app())
      .post("/api/v1/ai/sales-assistant/draft-quotation")
      .send({ text: "Besoin de 20 filtres a huile" })
      .expect(200);

    expect(response.body.data).toMatchObject({
      status: "draft",
      currency: "MRU",
      confidence: "mock"
    });
    expect(response.body.data.items[0]).toMatchObject({
      sku: "FIL-H-2205",
      quantity: 20
    });
  });
});
