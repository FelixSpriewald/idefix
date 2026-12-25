import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "./db/index.ts";

// Kann der Prozess arbeiten? Postgres muss binnen 1 s antworten (SpiceDB kommt mit #12).
export async function postgresReady(): Promise<boolean> {
	try {
		await Promise.race([
			getDb().execute(sql`select 1`),
			new Promise((_, reject) =>
				setTimeout(() => reject(new Error("Timeout")), 1000),
			),
		]);
		return true;
	} catch {
		return false;
	}
}
