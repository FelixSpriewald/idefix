import { loadConfig } from "../config.ts";
import { createSpiceDb } from "../spicedb/client.ts";
import {
	getBoss,
	SPICEDB_WRITE,
	type SpicedbWriteJob,
	type SpicedbWriteResult,
} from "./boss.ts";
import { handleSpicedbWrite } from "./spicedb-write.ts";

// Worker im Next-Prozess (ADR-0031), gestartet aus instrumentation.ts. Holt Outbox-Jobs ab und
// schreibt sie nach SpiceDB. Wirft der Handler, wiederholt pg-boss den Job später.
export async function startWorker(): Promise<void> {
	try {
		const c = loadConfig();
		const spicedb = createSpiceDb(c.SPICEDB_ENDPOINT, c.SPICEDB_TOKEN);
		const boss = await getBoss();
		// Ein Job pro Aufruf (batchSize 1): Der Rückgabewert wird zum Output des Jobs
		await boss.work<SpicedbWriteJob, SpicedbWriteResult>(
			SPICEDB_WRITE,
			async ([job]) => {
				if (!job) throw new Error("pg-boss: leerer Batch");
				return handleSpicedbWrite(spicedb, job.data);
			},
		);
		// docker stop: laufende Jobs zu Ende bringen, keine neuen mehr holen
		process.once("SIGTERM", () => {
			boss.stop({ graceful: true }).catch(() => {});
		});
		console.log(`pg-boss: Worker für ${SPICEDB_WRITE} läuft`);
	} catch (err) {
		// Postgres beim Start nicht erreichbar: nicht abstürzen, gleich noch einmal versuchen.
		// Die Jobs warten so lange in Postgres.
		console.error(
			"pg-boss: Worker-Start fehlgeschlagen, neuer Versuch in 5 s",
			err,
		);
		setTimeout(startWorker, 5000);
	}
}
