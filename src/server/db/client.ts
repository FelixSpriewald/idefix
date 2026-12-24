import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.ts";

export function createDb(databaseUrl: string) {
	// Pool: hält wenige offene Verbindungen und verteilt Abfragen darauf. Verbindet erst bei Bedarf.
	const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
	return { db: drizzle(pool, { schema }), pool };
}

export type Db = ReturnType<typeof createDb>["db"];
