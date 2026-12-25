import "server-only";
import { asc } from "drizzle-orm";
import { getDb } from "./db/index.ts";
import { groups } from "./db/schema.ts";
import { requireUser } from "./session.ts";

// Datenmodul (ADR-0028): Seiten, Server Actions und später eine Agenten-API nutzen dieselben
// Funktionen. Ab #12 prüft genau hier SpiceDB, was der angemeldete Mensch sehen darf.
// `server-only`: Der Build bricht, falls eine Client Component diese Datei importiert.
export async function listGroups() {
	// Wer fragt? Ohne Session zum Login. Ab #12 entscheidet SpiceDB, welche Gruppen er sieht.
	await requireUser();
	return getDb().select().from(groups).orderBy(asc(groups.name));
}

export type Group = Awaited<ReturnType<typeof listGroups>>[number];
