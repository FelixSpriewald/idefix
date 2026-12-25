import { z } from "zod";

// 12-Factor (ADR-0017): alles, was sich zwischen Umgebungen unterscheidet, kommt aus der Umgebung.
// Das Schema ist die einzige Stelle, an der App-Variablen gelesen werden. Next selbst liest
// PORT/HOSTNAME und lädt in der Entwicklung .env automatisch.
const Config = z.object({
	// Öffentliche Adresse hinter Caddy; braucht später der Login (Redirect-URI, #11)
	PUBLIC_URL: z.url(),
	// Postgres der App (Rolle/DB idefix, ADR-0009)
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
	// Login über Zitadel (ADR-0029): Issuer liefert per Discovery alle Endpunkte
	OIDC_ISSUER: z.url({ protocol: /^https$/ }),
	OIDC_CLIENT_ID: z.string().min(1),
	// Geheim: nur in .env bzw. Compose-Umgebung, nie im Repo
	OIDC_CLIENT_SECRET: z.string().min(20),
	// Rechte (ADR-0030): host:port, lokal 127.0.0.1:50051, im Container spicedb:50051
	SPICEDB_ENDPOINT: z.string().regex(/^[\w.-]+:\d+$/),
	// Geheim: Preshared Key von SpiceDB (platform-infra SPICEDB_PRESHARED_KEY)
	SPICEDB_TOKEN: z.string().min(16),
});

export type Config = z.infer<typeof Config>;

let cached: Config | undefined;

// Wird beim Serverstart aus instrumentation.ts aufgerufen: falsche Konfiguration bricht sofort ab
// statt beim ersten Request.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
	if (cached) return cached;
	const result = Config.safeParse(env);
	if (!result.success) {
		console.error(`Ungültige Konfiguration:\n${z.prettifyError(result.error)}`);
		process.exit(1);
	}
	cached = result.data;
	return cached;
}
