import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./db/index.ts";
import { groups } from "./db/schema.ts";
import { requireUser } from "./session.ts";
import { canViewGroup, lookupGroupIds } from "./spicedb/index.ts";

// Datenmodul (ADR-0028, ADR-0030): Rechte aus SpiceDB, Daten aus Postgres. Seiten, Server Actions
// und später eine Agenten-API nutzen dieselben Funktionen, die Prüfung steckt hier und nirgends sonst.
// `server-only`: Der Build bricht, falls eine Client Component diese Datei importiert.

// Liste: erst die erlaubten IDs aus SpiceDB, dann nur diese Zeilen aus Postgres.
// Fehler von SpiceDB werden nicht abgefangen: lieber eine Fehlerseite als zu viel zeigen (fail closed).
export async function listGroups() {
	const user = await requireUser();
	const ids = await lookupGroupIds(user);
	if (ids.length === 0) return [];
	return getDb()
		.select()
		.from(groups)
		.where(inArray(groups.id, ids))
		.orderBy(asc(groups.name));
}

// Einzelne Gruppe: null heißt "gibt es nicht ODER darfst du nicht sehen" (404 statt 403)
export async function getGroup(id: string) {
	const user = await requireUser();
	if (!z.uuid().safeParse(id).success) return null;
	if (!(await canViewGroup(user, id))) return null;
	const [row] = await getDb().select().from(groups).where(eq(groups.id, id));
	return row ?? null;
}

export type Group = NonNullable<Awaited<ReturnType<typeof getGroup>>>;
