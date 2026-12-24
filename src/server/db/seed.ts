// Beispieldaten für die Entwicklung: `pnpm db:seed`. Idempotent: mehrfach ausführbar.
// Feste IDs, damit #12 genau diese Gruppen in SpiceDB verknüpfen kann.
import { createDb } from "./client.ts";
import { groups } from "./schema.ts";

export const seedGroups = [
	{
		id: "01a2a9b2-900b-7299-97c6-a14f63cce93f",
		name: "Familie",
		description: "Familienmitglieder",
	},
	{
		id: "01a2a9b2-900b-72a7-bb51-7e9f92d6b79d",
		name: "Freunde",
		description: "Enge Freunde",
	},
] as const;

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");

const { db, pool } = createDb(url);
const inserted = await db
	.insert(groups)
	.values([...seedGroups])
	.onConflictDoNothing({ target: groups.id })
	.returning({ id: groups.id });
console.log(
	`Seed: ${inserted.length} neu, ${seedGroups.length - inserted.length} schon vorhanden`,
);
await pool.end();
