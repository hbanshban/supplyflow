/**
 * Access gate for every /api/v1/cai/* endpoint.
 *
 * Order of checks (fail closed at each step):
 *   1. CAI_TOOLS_ENABLED=false            -> 403 feature_disabled
 *   2. local demo bypass (non-production)  -> allow
 *   3. CAI_TOOLS_REQUIRE_TOKEN=false       -> allow
 *   4. Bearer token must match CAI_TOOLS_SERVICE_TOKEN -> else 401 unauthorized
 *
 * The token is never logged and never leaves the server. The browser must never
 * hold it: the admin UI calls a same-origin Next.js route which forwards
 * server-side (see docs/CAI_TOOLS_AUTH.md).
 *
 * This gate is global/service-level. The per-tenant `ai_sales_assistant` feature
 * flag is enforced separately inside the routes.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env, caiLocalDemoBypassActive } from "../../config/env.js";
import { AppError } from "../../http/app-error.js";

/** Compares SHA-256 digests so the comparison is constant-time and length-independent. */
function tokensMatch(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Extracts the token from `Authorization: Bearer <token>` without logging it. */
function bearerToken(req: Request): string | null {
  const header = req.header("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export type CaiAuthMode = "local-demo-bypass" | "token" | "token-not-required";

export function caiToolsAuth(req: Request, _res: Response, next: NextFunction): void {
  // 1. Master switch.
  if (!env.CAI_TOOLS_ENABLED) {
    throw new AppError(403, "feature_disabled", "CAI tool endpoints are disabled on this server.");
  }

  // 2. Explicit, opt-in local demo bypass. Never honoured in production.
  if (caiLocalDemoBypassActive()) {
    req.context.caiAuthMode = "local-demo-bypass";
    return next();
  }

  // 3. Token explicitly not required (e.g. an isolated private network).
  if (!env.CAI_TOOLS_REQUIRE_TOKEN) {
    req.context.caiAuthMode = "token-not-required";
    return next();
  }

  // 4. Token required.
  const expected = env.CAI_TOOLS_SERVICE_TOKEN?.trim();
  if (!expected) {
    // Misconfiguration: required but absent. Fail closed rather than allow.
    throw new AppError(401, "unauthorized", "CAI service token is not configured on this server.");
  }

  const provided = bearerToken(req);
  if (!provided || !tokensMatch(provided, expected)) {
    throw new AppError(401, "unauthorized", "A valid CAI service token is required.");
  }

  req.context.caiAuthMode = "token";
  return next();
}
