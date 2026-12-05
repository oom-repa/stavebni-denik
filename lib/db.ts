import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Připojení se vytváří až při prvním dotazu, aby build proběhl i bez DATABASE_URL.
let instance: NodePgDatabase<typeof schema> | undefined;

export function db() {
  if (!instance) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    instance = drizzle(pool, { schema });
  }
  return instance;
}
