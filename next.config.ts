import type { NextConfig } from "next";

const config: NextConfig = {
	// Image (#13, ADR-0027): Next kopiert nur die zur Laufzeit nötigen Dateien nach .next/standalone
	output: "standalone",
	// Dev-Server hinter Caddy: Next blockt sonst Anfragen fremder Origins an Dev-Ressourcen (HMR)
	allowedDevOrigins: ["idefix.local.spriewald.dev"],
	// OTel patcht Pakete beim Laden (require-Hooks); gebündelt sähe es sie nicht
	serverExternalPackages: [
		"@opentelemetry/auto-instrumentations-node",
		"@opentelemetry/sdk-node",
		"import-in-the-middle",
		// Bleiben als Pakete im Image: das Migrations-Skript (idefix-migrate) lädt sie direkt
		"drizzle-orm",
		"pg",
		// gRPC zu SpiceDB: extern, damit die OTel-Instrumentierung von grpc-js greift
		"@authzed/authzed-node",
		"@grpc/grpc-js",
		// Outbox (ADR-0031): spricht über pg, dessen Instrumentierung soll greifen
		"pg-boss",
	],
	// Kein "X-Powered-By: Next.js"-Header
	poweredByHeader: false,
	// Migrations-Job (idefix-migrate) im selben Image: Skript, SQL-Dateien und drizzle-orm mitnehmen
	outputFileTracingIncludes: {
		"/readyz": [
			"./src/server/db/{migrate,client,schema}.ts",
			"./drizzle/**/*",
			"./node_modules/drizzle-orm/**/*.js",
			"./node_modules/drizzle-orm/package.json",
		],
	},
	// Keine Upgrade-Abfragen für Agenten (ADR-0016); AGENTS.md mit den Next-Hinweisen bleibt
	experimental: { agentUpgrade: false },
};

export default config;
