import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { AppError } from "../http/app-error.js";
import { errorHandler } from "./error-handler.js";

/**
 * These prove the generic error mapping: unknown/invalid fields and malformed
 * payloads become 400s with safe messages (no schema dump / stack trace), while
 * auth/permission/not-found statuses are preserved. All CRUD routes funnel their
 * Prisma errors through this handler, so this is what turns the integration-found
 * "500 on unknown field" into a 400.
 */
function appThatThrows(err: unknown) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.context = { requestId: "test" };
    next();
  });
  app.post("/boom", (_req, _res, next) => next(err));
  // A route whose body must be parsed, to exercise the malformed-JSON path.
  app.post("/echo", (req, res) => res.json({ data: req.body }));
  app.use(errorHandler);
  return app;
}

const CLIENT_VERSION = "5.18.0";

describe("errorHandler — Prisma validation mapping", () => {
  it("maps a Prisma validation error (unknown field) to 400 without leaking the schema", async () => {
    const err = new Prisma.PrismaClientValidationError(
      "\nInvalid `prisma.product.create()` invocation in\n  ...\nUnknown argument `purchasePrice`. Available options are marked with ?.",
      { clientVersion: CLIENT_VERSION },
    );
    const res = await request(appThatThrows(err)).post("/boom").expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.message).toContain("purchasePrice");
    // no schema dump / invocation trace leaked
    expect(res.body.error.message).not.toContain("invocation");
    expect(res.body.error.message).not.toContain("Available options");
  });

  it("maps a unique-constraint violation (P2002) to 409", async () => {
    const err = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
      code: "P2002",
      clientVersion: CLIENT_VERSION,
      meta: { target: ["tenantId", "sku"] },
    });
    const res = await request(appThatThrows(err)).post("/boom").expect(409);
    expect(res.body.error.code).toBe("CONFLICT");
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  it("maps a missing-record error (P2025) to 404", async () => {
    const err = new Prisma.PrismaClientKnownRequestError("Record not found", {
      code: "P2025",
      clientVersion: CLIENT_VERSION,
    });
    await request(appThatThrows(err)).post("/boom").expect(404);
  });

  it("maps a foreign-key error (P2003) to 400", async () => {
    const err = new Prisma.PrismaClientKnownRequestError("FK failed", {
      code: "P2003",
      clientVersion: CLIENT_VERSION,
    });
    await request(appThatThrows(err)).post("/boom").expect(400);
  });

  it("returns 400 for malformed JSON bodies", async () => {
    const res = await request(appThatThrows(null))
      .post("/echo")
      .set("content-type", "application/json")
      .send("{ not json")
      .expect(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("preserves AppError statuses (401/403/404)", async () => {
    for (const [status, code] of [
      [401, "unauthorized"],
      [403, "forbidden"],
      [404, "NOT_FOUND"],
    ] as const) {
      const res = await request(appThatThrows(new AppError(status, code, "x"))).post("/boom").expect(status);
      expect(res.body.error.code).toBe(code);
    }
  });

  it("falls back to 500 for a truly unexpected error", async () => {
    const res = await request(appThatThrows(new Error("kaboom"))).post("/boom").expect(500);
    expect(res.body.error.code).toBe("INTERNAL_SERVER_ERROR");
  });
});
