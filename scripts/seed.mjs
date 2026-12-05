// Nahraje seed.sql (fiktivní / volná data). Spouštět ručně: npm run db:seed
import { readFile } from "node:fs/promises";
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
await client.end();
console.log("seed: hotovo");
