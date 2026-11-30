import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma";

/**
 * Isolated client for tests against a disposable database.
 *
 * Lives apart from `lib/prisma` on purpose: that module opens its pool at
 * import time, so importing it statically would bind whichever
 * `DATABASE_URL` happens to be set before the test repoints it. This module
 * has no side effects — the pool opens on first query.
 *
 * `maxConnections` preserves the old `connection_limit=1` convention
 * (node-postgres ignores the unknown query parameter, so URLs built the old
 * way keep working unchanged).
 */
export function createTestPrismaClient(
  databaseUrl: string,
  maxConnections = 1,
): PrismaClient {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: maxConnections,
  });
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}
