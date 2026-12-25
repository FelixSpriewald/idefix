// Beispieldaten für die Entwicklung: `pnpm db:seed`. Idempotent: mehrfach ausführbar.
// Legt Gruppen in Postgres an und ihre Org-Zugehörigkeit in SpiceDB (ADR-0030). Feste IDs: Die ID
// in Postgres ist dieselbe wie in SpiceDB (group:<id>).
import { createSpiceDb, object, subject, v1 } from "../spicedb/client.ts";
import { createDb } from "./client.ts";
import { groups } from "./schema.ts";
import { seedGroups } from "./seed-data.ts";

const env = (name: string) => {
	const value = process.env[name];
	if (!value) throw new Error(`${name} fehlt`);
	return value;
};

const { db, pool } = createDb(env("DATABASE_URL"));
const inserted = await db
	.insert(groups)
	.values(seedGroups.map(({ inOrg: _, ...g }) => g))
	.onConflictDoNothing({ target: groups.id })
	.returning({ id: groups.id });
console.log(
	`Postgres: ${inserted.length} neu, ${seedGroups.length - inserted.length} schon vorhanden`,
);
await pool.end();

// TOUCH = anlegen oder unverändert lassen; mehrfach ausführbar (CREATE würde beim zweiten Mal scheitern)
const spicedb = createSpiceDb(env("SPICEDB_ENDPOINT"), env("SPICEDB_TOKEN"));
const updates = seedGroups
	.filter((g) => g.inOrg)
	.map((g) =>
		v1.RelationshipUpdate.create({
			operation: v1.RelationshipUpdate_Operation.TOUCH,
			relationship: v1.Relationship.create({
				resource: object("group", g.id),
				relation: "organization",
				subject: subject("organization", "spriewald"),
			}),
		}),
	);
await spicedb.promises.writeRelationships(
	v1.WriteRelationshipsRequest.create({ updates }),
);
console.log(
	`SpiceDB: ${updates.length} Tupel group:<id>#organization@organization:spriewald`,
);
spicedb.close();
