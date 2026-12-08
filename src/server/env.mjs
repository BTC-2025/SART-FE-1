import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const backendEnvPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "SART-BE-1-Admin",
  ".env",
);

if (existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath, override: false });
}
