import { PgBoss } from "pg-boss";
import { loadConfig } from "../config.ts";

// pg-boss (ADR-0014, ADR-0031): Job-Queue in Postgres, Schema `pgboss` (legt pg-boss selbst an).
// Ohne server-only: instrumentation.ts startet hierüber den Worker.

// Outbox-Queue: Aufträge "schreib das nach SpiceDB", angelegt in derselben Transaktion wie die Daten
export const SPICEDB_WRITE = "spicedb-write";
// Hierhin wandern Jobs, deren Wiederholungen alle gescheitert sind (zum Ansehen und Neu-Anstoßen)
const SPICEDB_WRITE_DEAD = "spicedb-write-dead";

export type SpicedbWriteJob =
	| { kind: "group.created"; groupId: string; organizationId: string }
	| { kind: "group.deleted"; groupId: string };

// Output des Jobs: ab diesem Stand enthält SpiceDB die Änderung (für at_least_as_fresh)
export type SpicedbWriteResult = { zedToken: string };

// Eine Instanz pro Prozess, gestartet beim ersten Zugriff (wie getDb)
const g = globalThis as { idefixBoss?: Promise<PgBoss> };

export function getBoss(): Promise<PgBoss> {
	g.idefixBoss ??= start().catch((err) => {
		// Nicht den Fehler cachen: beim nächsten Aufruf neu versuchen
		delete g.idefixBoss;
		throw err;
	});
	return g.idefixBoss;
}

async function start(): Promise<PgBoss> {
	const boss = new PgBoss({
		connectionString: loadConfig().DATABASE_URL,
		max: 3,
		// LISTEN/NOTIFY: Der Worker wacht beim COMMIT sofort auf statt erst beim nächsten Poll
		useListenNotify: true,
		// Trace-Kontext am Job speichern: SpiceDB-Schreiben hängt im Trace unter der Action
		openTelemetry: { propagateContext: true },
	});
	boss.on("error", (err) => console.error("pg-boss:", err));
	await boss.start();
	await boss.createQueue(SPICEDB_WRITE_DEAD);
	await boss.createQueue(SPICEDB_WRITE, {
		// Wiederholen mit wachsendem Abstand (2 s, 4 s, 8 s … höchstens 5 min), dann Dead Letter
		retryLimit: 20,
		retryDelay: 2,
		retryBackoff: true,
		retryDelayMax: 300,
		deadLetter: SPICEDB_WRITE_DEAD,
		notify: true,
	});
	return boss;
}

// Auf einen Job warten (ADR-0031: "sofort sichtbar"). null = nicht rechtzeitig fertig.
export async function waitForJob(
	id: string,
	timeoutMs = 5000,
): Promise<SpicedbWriteResult | null> {
	const boss = await getBoss();
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		const [job] = await boss.findJobs<SpicedbWriteJob>(SPICEDB_WRITE, { id });
		if (job?.state === "completed") return job.output as SpicedbWriteResult;
		await new Promise((r) => setTimeout(r, 100));
	}
	return null;
}
