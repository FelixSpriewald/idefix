// Schreibt die OpenAPI-Beschreibung als Datei, ohne Server und ohne DB (`pnpm api:types`).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createApp } from "../app.ts";
import type { Db } from "../db/client.ts";

const out = process.argv[2] ?? "dist/openapi.json";
// Für die Beschreibung werden keine Abfragen ausgeführt; die DB wird nie benutzt.
const app = createApp({ db: {} as Db });
const doc = app.getOpenAPI31Document({
	openapi: "3.1.0",
	info: { title: "Idefix API", version: "0.1.0" },
});
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`OpenAPI → ${out}`);
