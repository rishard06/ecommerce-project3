import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7 Beverley Hills: connection URLs live here, not in the schema.
// `env()` reads the process environment; the CLI loads `.env` before
// evaluating this file, and CI exports DATABASE_URL directly.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
