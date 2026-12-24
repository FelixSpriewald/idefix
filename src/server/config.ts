import { z } from "zod";

// 12-Factor (ADR-0017): alles, was sich zwischen Umgebungen unterscheidet, kommt aus der Umgebung.
// Das Schema ist die einzige Stelle, an der Variablen gelesen werden.
const Config = z.object({
	NODE_ENV: z.enum(["development", "production"]).default("development"),
	HOST: z.string().default("127.0.0.1"),
	PORT: z.coerce.number().int().min(1).max(65535).default(3000),
	// Öffentliche Adresse hinter Caddy; braucht später der Login (Redirect-URI, #11)
	PUBLIC_URL: z.url(),
	// Postgres der App (Rolle/DB idefix, ADR-0009)
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type Config = z.infer<typeof Config>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
	const result = Config.safeParse(env);
	if (!result.success) {
		// Sofort und vollständig abbrechen statt beim ersten Request
		console.error(`Ungültige Konfiguration:\n${z.prettifyError(result.error)}`);
		process.exit(1);
	}
	return result.data;
}
