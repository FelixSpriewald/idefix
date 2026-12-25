import { PHASE_PRODUCTION_BUILD } from "next/constants";

// Next ruft register() einmal beim Serverstart auf, vor dem ersten Request (ADR-0028).
export async function register() {
	// Nur in der Node-Laufzeit, nicht in der Edge-Laufzeit (die wir nicht nutzen)
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	// `next build` ruft register() auch auf: Beim Bauen gibt es keine Konfiguration (keine .env
	// im Image) und nichts zu messen
	if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;
	// Falsche Konfiguration: sofort mit allen Fehlern abbrechen (Exit 1)
	const { loadConfig } = await import("./server/config.ts");
	loadConfig();
	await import("./instrumentation.node.ts");
	// Outbox-Worker (ADR-0031): nach OTel laden, damit pg und gRPC schon instrumentiert sind.
	// Kein await auf die Jobs: register() blockiert den Serverstart nur bis zum Anmelden.
	const { startWorker } = await import("./server/jobs/worker.ts");
	await startWorker();
}
