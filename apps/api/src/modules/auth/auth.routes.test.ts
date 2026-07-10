import express from "express";
import bcrypt from "bcryptjs";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { authRouter } from "./auth.routes.js";

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    tenant: { findFirst: vi.fn() },
    user: { findFirst: vi.fn(), update: vi.fn() },
    userRole: { findMany: vi.fn() }
  }
}));

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "test-request" };
    next();
  });
  testApp.use("/api/v1/auth", authRouter);
  testApp.get("/protected", (req, _res, next) => {
    req.context = {
      requestId: "test-request",
      userId: "user-id",
      permissions: ["products.read"]
    };
    next();
  }, requirePermission("products.write"), (_req, res) => res.json({ ok: true }));
  testApp.use(errorHandler);
  return testApp;
}

const tenant = {
  id: "tenant-id",
  slug: "matos",
  name: "MATOS",
  status: "active"
};

function user(passwordHash: string) {
  return {
    id: "user-id",
    email: "admin@supplyflow.local",
    fullName: "SupplyFlow Admin",
    passwordHash,
    status: "active",
    deletedAt: null
  };
}

function userRoles() {
  return [
    {
      role: {
        id: "role-id",
        name: "Super Admin",
        slug: "super-admin",
        status: "active",
        deletedAt: null,
        rolePermissions: [
          { permission: { code: "products.read" } },
          { permission: { code: "products.write" } }
        ]
      }
    }
  ];
}

describe("auth routes", () => {
  beforeEach(() => {
    vi.mocked(prisma.tenant.findFirst).mockReset();
    vi.mocked(prisma.user.findFirst).mockReset();
    vi.mocked(prisma.user.update).mockReset();
    vi.mocked(prisma.userRole.findMany).mockReset();
  });

  it("rejects invalid credentials", async () => {
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenant as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);

    const response = await request(app())
      .post("/api/v1/auth/login")
      .send({ tenantCode: "matos", email: "admin@supplyflow.local", password: "bad" })
      .expect(401);

    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("logs in with valid credentials and returns a token", async () => {
    const hash = await bcrypt.hash("local-password", 4);
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenant as never);
    vi.mocked(prisma.user.findFirst).mockResolvedValue(user(hash) as never);
    vi.mocked(prisma.userRole.findMany).mockResolvedValue(userRoles() as never);
    vi.mocked(prisma.user.update).mockResolvedValue({} as never);

    const response = await request(app())
      .post("/api/v1/auth/login")
      .send({ tenantCode: "matos", email: "admin@supplyflow.local", password: "local-password" })
      .expect(200);

    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.permissions).toContain("products.write");
  });

  it("denies routes when a required permission is missing", async () => {
    const response = await request(app()).get("/protected").expect(403);

    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});
