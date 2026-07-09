import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const workspaceRoot = path.resolve(process.cwd(), "../..");
const envExamplePath = path.join(workspaceRoot, ".env.example");
const envPath = path.join(workspaceRoot, ".env");
const localEnvPath = path.join(process.cwd(), ".env");

if (fs.existsSync(envExamplePath)) {
  dotenv.config({ path: envExamplePath });
}

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath, override: true });
}

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath, override: true });
}

const prismaBin =
  process.platform === "win32"
    ? path.join(workspaceRoot, "node_modules", ".bin", "prisma.cmd")
    : path.join(workspaceRoot, "node_modules", ".bin", "prisma");

const result = spawnSync(prismaBin, process.argv.slice(2), {
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32"
});

if (result.error) {
  console.error(result.error);
}

process.exit(result.status ?? 1);
