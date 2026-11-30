import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

/**
 * Prisma 7 removed the schema `url` and the constructor `datasourceUrl`:
 * the client takes a driver adapter instead. The pool is lazy — no
 * connection opens at import time — but it does capture
 * `process.env.DATABASE_URL`, so tests repoint the variable before importing
 * this module (see the dynamic imports in the DB suites) or use the
 * side-effect-free `createTestPrismaClient` from `lib/prisma-test-client`.
 */
function createClient(databaseUrl: string | undefined): PrismaClient {
  const pool = new Pool({ connectionString: databaseUrl });
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export const prisma =
  globalForPrisma.prisma || createClient(process.env.DATABASE_URL);

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
