import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The middleware reads a parsed env object, so we mock the module and mutate it per test.
vi.mock("../../config/env.js", () => {
  const env = {
    NODE_ENV: "development",
    PORT: 4000,
    DATABASE_URL: "postgresql://x",
    CAI_TOOLS_ENABLED: true,
    CAI_TOOLS_REQUIRE_TOKEN: true,
    CAI_TOOLS_SERVICE_TOKEN: "s3cret-token",
    CAI_TOOLS_LOCAL_DEMO_BYPASS: false,
  };
  return {
    env,
    caiLocalDemoBypassActive: () => env.CAI_TOOLS_LOCAL_DEMO_BYPASS && env.NODE_ENV !== "production",
  };
});

const { env } = await import("../../config/env.js");
const { caiToolsAuth } = await import("./cai-auth.middleware.js");
const { errorHandler } = await import("../../middleware/error-handler.js");

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "test" };
    next();
  });
  testApp.post("/api/v1/cai/ping", caiToolsAuth, (req, res) =>
    res.json({ data: { ok: true, mode: req.context.caiAuthMode } }),
  );
  testApp.use(errorHandler);
  return testApp;
}

describe("caiToolsAuth", () => {
  beforeEach(() => {
    // Reset to the hardened baseline before each test.
    Object.assign(env, {
      NODE_ENV: "development",
      CAI_TOOLS_ENABLED: true,
      CAI_TOOLS_REQUIRE_TOKEN: true,
      CAI_TOOLS_SERVICE_TOKEN: "s3cret-token",
      CAI_TOOLS_LOCAL_DEMO_BYPASS: false,
    });
  });

  it("returns 403 feature_disabled when CAI_TOOLS_ENABLED=false", async () => {
    env.CAI_TOOLS_ENABLED = false;
    const res = await request(app()).post("/api/v1/cai/ping").expect(403);
    expect(res.body.error.code).toBe("feature_disabled");
  });

  it("returns 401 unauthorized when the token is missing", async () => {
    const res = await request(app()).post("/api/v1/cai/ping").expect(401);
    expect(res.body.error.code).toBe("unauthorized");
  });

  it("returns 401 unauthorized when the token is invalid", async () => {
    const res = await request(app())
      .post("/api/v1/cai/ping")
      .set("authorization", "Bearer wrong-token")
      .expect(401);
    expect(res.body.error.code).toBe("unauthorized");
  });

  it("accepts a valid Bearer token", async () => {
    const res = await request(app())
      .post("/api/v1/cai/ping")
      .set("authorization", "Bearer s3cret-token")
      .expect(200);
    expect(res.body.data.mode).toBe("token");
  });

  it("fails closed (401) when a token is required but none is configured", async () => {
    env.CAI_TOOLS_SERVICE_TOKEN = "";
    const res = await request(app()).post("/api/v1/cai/ping").expect(401);
    expect(res.body.error.code).toBe("unauthorized");
  });

  it("local demo bypass works outside production", async () => {
    env.CAI_TOOLS_LOCAL_DEMO_BYPASS = true;
    env.NODE_ENV = "development";
    const res = await request(app()).post("/api/v1/cai/ping").expect(200);
    expect(res.body.data.mode).toBe("local-demo-bypass");
  });

  it("local demo bypass is IGNORED in production (still requires a token)", async () => {
    env.CAI_TOOLS_LOCAL_DEMO_BYPASS = true;
    env.NODE_ENV = "production";
    await request(app()).post("/api/v1/cai/ping").expect(401);

    // ...and a valid token still works in production.
    const ok = await request(app())
      .post("/api/v1/cai/ping")
      .set("authorization", "Bearer s3cret-token")
      .expect(200);
    expect(ok.body.data.mode).toBe("token");
  });

  it("allows when the token is explicitly not required", async () => {
    env.CAI_TOOLS_REQUIRE_TOKEN = false;
    const res = await request(app()).post("/api/v1/cai/ping").expect(200);
    expect(res.body.data.mode).toBe("token-not-required");
  });

  it("never echoes the token in an error response", async () => {
    const res = await request(app())
      .post("/api/v1/cai/ping")
      .set("authorization", "Bearer wrong-token")
      .expect(401);
    expect(JSON.stringify(res.body)).not.toContain("s3cret-token");
    expect(JSON.stringify(res.body)).not.toContain("wrong-token");
  });
});
