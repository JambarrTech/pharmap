import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

type Db = NeonDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { pharmapPool?: Pool; pharmapDb?: Db };

export function getDb(): Db {
  if (globalForDb.pharmapDb) return globalForDb.pharmapDb;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis pour accéder à la base.");
  neonConfig.webSocketConstructor = globalThis.WebSocket as unknown as typeof WebSocket;
  const pool = globalForDb.pharmapPool ?? new Pool({ connectionString: url, max: 5 });
  globalForDb.pharmapPool = pool;
  globalForDb.pharmapDb = drizzle(pool, { schema });
  return globalForDb.pharmapDb;
}

export { schema };
