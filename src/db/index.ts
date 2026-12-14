import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import path from "node:path";
import fs from "node:fs";

export type AppDatabase = ReturnType<typeof drizzlePglite<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __roomnextDb?: AppDatabase;
  __roomnextPglite?: PGlite;
  __roomnextInitPromise?: Promise<void>;
};

function createDb(): { db: AppDatabase; pglite?: PGlite } {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl && (databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://"))) {
    const sql = neon(databaseUrl);
    // Cast to AppDatabase so callers have a unified Drizzle PostgreSQL type
    const db = drizzleNeon(sql, { schema }) as unknown as AppDatabase;
    return { db };
  }

  const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
  if (isTest) {
    const client = new PGlite("memory://");
    const db = drizzlePglite(client, { schema });
    return { db, pglite: client };
  }

  const dataDir = path.join(process.cwd(), ".data", "roomnext-pg");
  fs.mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite(client, { schema });
  return { db, pglite: client };
}

function getOrCreateDb() {
  if (!globalForDb.__roomnextDb) {
    const created = createDb();
    globalForDb.__roomnextDb = created.db;
    globalForDb.__roomnextPglite = created.pglite;
  }
  return {
    db: globalForDb.__roomnextDb,
    pglite: globalForDb.__roomnextPglite,
  };
}

export const { db } = getOrCreateDb();

export function getPgliteClient(): PGlite | undefined {
  return getOrCreateDb().pglite;
}

/**
 * Allows tests to inject a fresh in-memory PGlite database instance.
 */
export function setTestDb(dbInstance: AppDatabase, pgliteClient?: PGlite) {
  globalForDb.__roomnextDb = dbInstance;
  globalForDb.__roomnextPglite = pgliteClient;
}
