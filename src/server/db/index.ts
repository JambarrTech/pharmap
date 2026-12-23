import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type Db = NeonHttpDatabase<typeof schema>;

let client: Db | null = null;

export function getDb(): Db {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis pour accéder à la base.");
  client = drizzle(neon(url), { schema });
  return client;
}

export { schema };
