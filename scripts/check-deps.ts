// dependencies = nur, was zur Laufzeit im Image gebraucht wird (#13). Alles andere bündelt
// Next beim Build; es gehört zu devDependencies. `shadcn add` trägt Pakete aber unter
// dependencies ein, deshalb prüft `pnpm verify` das hier.
import { readFileSync } from "node:fs";

const runtime = new Set([
	"@authzed/authzed-node",
	"@opentelemetry/api",
	"@opentelemetry/auto-instrumentations-node",
	"@opentelemetry/sdk-node",
	"drizzle-orm",
	"import-in-the-middle",
	"next",
	"openid-client",
	"pg-boss",
	"pg",
	"react",
	"react-dom",
	"server-only",
	"zod",
]);
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
	dependencies?: Record<string, string>;
};
const wrong = Object.keys(pkg.dependencies ?? {}).filter(
	(name) => !runtime.has(name),
);
if (wrong.length > 0) {
	console.error(
		`Nicht für die Laufzeit: ${wrong.join(", ")}\n→ nach devDependencies verschieben (oder in scripts/check-deps.ts als Laufzeit-Paket eintragen).`,
	);
	process.exit(1);
}
