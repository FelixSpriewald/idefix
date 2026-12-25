import "server-only";
import { loadConfig } from "../config.ts";
import { createDb } from "./client.ts";

// Ein Pool pro Prozess, erst beim ersten Zugriff angelegt: `next build` lädt die Seiten-Module
// ohne Konfiguration. In der Entwicklung lädt Next Module bei Änderungen neu; ohne globalThis
// entstünde bei jedem Neuladen ein weiterer Pool mit offenen Verbindungen.
const g = globalThis as { idefixDb?: ReturnType<typeof createDb> };

export function getDb() {
	g.idefixDb ??= createDb(loadConfig().DATABASE_URL);
	return g.idefixDb.db;
}
