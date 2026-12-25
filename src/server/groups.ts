import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { z } from "zod";
import type { GroupInput } from "@/lib/group-form.ts";
import { getDb } from "./db/index.ts";
import { groups } from "./db/schema.ts";
import {
	getBoss,
	SPICEDB_WRITE,
	type SpicedbWriteJob,
	waitForJob,
} from "./jobs/boss.ts";
import { rememberZedToken, requireUser } from "./session.ts";
import {
	canManageGroup,
	canManageOrganization,
	canViewGroup,
	lookupGroupIds,
} from "./spicedb/index.ts";

// Bisher gibt es eine Org (Seed, ADR-0030)
const ORGANIZATION_ID = "spriewald";

// SpiceDB sagt nein. Actions machen daraus eine Meldung bzw. 404.
export class NotAllowedError extends Error {}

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

// Für die Oberfläche: Knöpfe nur zeigen, wenn die Aktion erlaubt wäre (geprüft wird trotzdem unten)
export async function canCreateGroups(): Promise<boolean> {
	return canManageOrganization(await requireUser(), ORGANIZATION_ID);
}

export async function canEditGroup(id: string): Promise<boolean> {
	return canManageGroup(await requireUser(), id);
}

// visible = der Outbox-Job ist durch, die Gruppe ist für den Anlegenden schon sichtbar
export type WriteResult = { id: string; visible: boolean };

// Anlegen (ADR-0031): Zeile und Outbox-Job in EINER Transaktion, dann kurz auf den Job warten
export async function createGroup(input: GroupInput): Promise<WriteResult> {
	const user = await requireUser();
	if (!(await canManageOrganization(user, ORGANIZATION_ID))) {
		throw new NotAllowedError();
	}
	const boss = await getBoss();

	// ── Kernstelle (#14) ─────────────────────────────────────────────────────────────────────
	// Zeile und Outbox-Job in EINER Transaktion. Wirft etwas darin, rollt Postgres beides zurück:
	// keine Gruppe, kein Job. Nach dem COMMIT gibt es beides, auch wenn der Prozess jetzt stirbt.
	const { id, jobId } = await getDb().transaction(async (tx) => {
		const [row] = await tx
			.insert(groups)
			.values(input)
			.returning({ id: groups.id });
		if (!row) throw new Error("INSERT lieferte keine Zeile");
		const job: SpicedbWriteJob = {
			kind: "group.created",
			groupId: row.id,
			organizationId: ORGANIZATION_ID,
		};
		// { db: fromDrizzle(tx, sql) }: pg-boss schreibt den Job über DIESE Transaktion statt über
		// seinen eigenen Pool. Ohne die Option läge der Job außerhalb und wäre sofort sichtbar.
		const jobId = await boss.send(SPICEDB_WRITE, job, {
			db: fromDrizzle(tx, sql),
		});
		return { id: row.id, jobId };
	});
	// ─────────────────────────────────────────────────────────────────────────────────────────

	return finish(id, jobId);
}

// Umbenennen: nur Postgres, SpiceDB weiß nichts von Namen. Kein Job nötig.
export async function updateGroup(id: string, input: GroupInput) {
	const user = await requireUser();
	if (!(await canManageGroup(user, id))) throw new NotAllowedError();
	await getDb()
		.update(groups)
		.set({ ...input, updatedAt: new Date() })
		.where(eq(groups.id, id));
}

// Löschen (ADR-0031): Zeile weg und Job "group.deleted" in einer Transaktion. Bis der Job läuft,
// zeigen übrige Tupel auf nichts; listGroups filtert sie über WHERE id IN heraus.
export async function deleteGroup(id: string): Promise<WriteResult> {
	const user = await requireUser();
	if (!(await canManageGroup(user, id))) throw new NotAllowedError();
	const boss = await getBoss();
	const jobId = await getDb().transaction(async (tx) => {
		await tx.delete(groups).where(eq(groups.id, id));
		const job: SpicedbWriteJob = { kind: "group.deleted", groupId: id };
		return boss.send(SPICEDB_WRITE, job, { db: fromDrizzle(tx, sql) });
	});
	return finish(id, jobId);
}

// Nach dem COMMIT: auf den Job warten und sein ZedToken an die Session hängen
async function finish(id: string, jobId: string | null): Promise<WriteResult> {
	if (!jobId) return { id, visible: false };
	const result = await waitForJob(jobId);
	if (result) await rememberZedToken(result.zedToken);
	return { id, visible: result !== null };
}
