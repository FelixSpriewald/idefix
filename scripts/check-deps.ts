// dependencies = nur, was der Server zur Laufzeit lädt (landet im Image, #13).
// Frontend-Pakete bündelt Vite; sie gehören zu devDependencies. `shadcn add` trägt sie aber
// unter dependencies ein, deshalb prüft `pnpm verify` das hier.
import { readFileSync } from "node:fs";

const server = new Set([
	"@hono/node-server",
	"@hono/zod-openapi",
	"@opentelemetry/api",
	"@opentelemetry/auto-instrumentations-node",
	"drizzle-orm",
	"hono",
	"import-in-the-middle",
	"pg",
	"zod",
]);
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
	dependencies?: Record<string, string>;
};
const wrong = Object.keys(pkg.dependencies ?? {}).filter(
	(name) => !server.has(name),
);
if (wrong.length > 0) {
	console.error(
		`Nicht für den Server: ${wrong.join(", ")}\n→ nach devDependencies verschieben (oder in scripts/check-deps.ts als Laufzeit-Paket eintragen).`,
	);
	process.exit(1);
}
