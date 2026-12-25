// Seitentest gegen den laufenden Server (#12): `pnpm smoke`, z. B. nach `pnpm dev`.
// Prüft die Rechte-Filterung mit einem Testnutzer, der nur Mitglied von "Familie" ist:
// /groups zeigt Familie, aber weder Freunde noch "Ohne Rechte"; die Einzelseite von
// "Ohne Rechte" ist 404. Schreiben (#14): Als reines Mitglied gibt es weder "Neue Gruppe" noch
// Bearbeiten. Session und Tupel werden danach immer wieder gelöscht.
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { createDb } from "../src/server/db/client.ts";
import { sessions } from "../src/server/db/schema.ts";
import { seedGroups } from "../src/server/db/seed-data.ts";
import {
	createSpiceDb,
	object,
	subject,
	v1,
} from "../src/server/spicedb/client.ts";

const env = (name: string) => {
	const value = process.env[name];
	if (!value) throw new Error(`${name} fehlt`);
	return value;
};
const base = env("PUBLIC_URL");
const [familie, freunde, ohneRechte] = seedGroups;
const tuple = v1.Relationship.create({
	resource: object("group", familie.id),
	relation: "member",
	subject: subject("user", "smoke-test"),
});
const write = (operation: v1.RelationshipUpdate_Operation) =>
	spicedb.promises.writeRelationships(
		v1.WriteRelationshipsRequest.create({
			updates: [
				v1.RelationshipUpdate.create({ operation, relationship: tuple }),
			],
		}),
	);

const { db, pool } = createDb(env("DATABASE_URL"));
const spicedb = createSpiceDb(env("SPICEDB_ENDPOINT"), env("SPICEDB_TOKEN"));
const id = randomBytes(32).toString("base64url");
const idHash = createHash("sha256").update(id).digest("hex");
const failures: string[] = [];
const check = (ok: boolean, what: string) => {
	console.log(`${ok ? "✓" : "✗"} ${what}`);
	if (!ok) failures.push(what);
};

try {
	await write(v1.RelationshipUpdate_Operation.TOUCH);
	await db.insert(sessions).values({
		idHash,
		sub: "smoke-test",
		name: "Smoke-Test",
		email: "",
		idToken: "-",
		expiresAt: new Date(Date.now() + 5 * 60 * 1000),
	});
	// SpiceDB-Cache (minimize_latency, ADR-0030): neues Tupel kann bis ~5 s brauchen
	await new Promise((r) => setTimeout(r, 6000));
	const get = (path: string) =>
		fetch(new URL(path, base), {
			headers: { cookie: `session=${id}` },
			redirect: "manual",
		});

	const list = await get("/groups");
	const html = await list.text();
	check(list.status === 200, `/groups → ${list.status}`);
	check(html.includes(familie.name), `"${familie.name}" sichtbar (Mitglied)`);
	check(!html.includes(freunde.name), `"${freunde.name}" nicht sichtbar`);
	check(!html.includes(ohneRechte.name), `"${ohneRechte.name}" nicht sichtbar`);
	const detail = await get(`/groups/${ohneRechte.id}`);
	check(detail.status === 404, `/groups/<Ohne Rechte> → ${detail.status}`);
	const own = await get(`/groups/${familie.id}`);
	const ownHtml = await own.text();
	check(own.status === 200, `/groups/<Familie> → ${own.status}`);

	// Schreibrechte (#14): Mitglied ≠ manage
	check(!html.includes("Neue Gruppe"), `kein "Neue Gruppe" (kein Org-Admin)`);
	const create = await get("/groups/new");
	check(create.status === 404, `/groups/new → ${create.status}`);
	check(
		!ownHtml.includes("Gruppe löschen"),
		`kein Bearbeiten/Löschen bei "${familie.name}" (nur Mitglied)`,
	);
} finally {
	await db.delete(sessions).where(eq(sessions.idHash, idHash));
	await write(v1.RelationshipUpdate_Operation.DELETE);
	await pool.end();
	spicedb.close();
}

if (failures.length > 0) {
	console.error(`Smoke-Test rot: ${failures.length} Prüfung(en)`);
	process.exit(1);
}
console.log("Smoke-Test grün");
