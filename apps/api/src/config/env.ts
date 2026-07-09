import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: "../../.env.example" });
dotenv.config({ path: "../../.env", override: true });
dotenv.config({ override: true });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1)
});

export const env = envSchema.parse(process.env);
