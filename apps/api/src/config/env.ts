import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: "../../.env.example" });
dotenv.config({ path: "../../.env", override: true });
dotenv.config({ override: true });

/** Accepts "true"/"1" (case-insensitive) as true; anything else (incl. unset) is false. */
const boolFromEnv = (defaultValue: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? defaultValue : /^(true|1)$/i.test(v)));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),

  // ── CAI tool endpoints (/api/v1/cai/*) — fail closed by default ──────────
  /** Master switch. When false, every CAI endpoint returns 403 feature_disabled. */
  CAI_TOOLS_ENABLED: boolFromEnv(false),
  /** When true, a valid Bearer service token is required. */
  CAI_TOOLS_REQUIRE_TOKEN: boolFromEnv(true),
  /** The service token. Never logged, never sent to a browser. */
  CAI_TOOLS_SERVICE_TOKEN: z.string().optional(),
  /** Skips the token check. Honoured ONLY when NODE_ENV !== "production". */
  CAI_TOOLS_LOCAL_DEMO_BYPASS: boolFromEnv(false)
});

export const env = envSchema.parse(process.env);

/** True only when the bypass is requested AND we are not in production. */
export function caiLocalDemoBypassActive(): boolean {
  return env.CAI_TOOLS_LOCAL_DEMO_BYPASS && env.NODE_ENV !== "production";
}
