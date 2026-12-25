import "server-only";
import * as client from "openid-client";
import { loadConfig } from "./config.ts";

// Discovery einmal pro Prozess: lädt aus /.well-known/openid-configuration alle Endpunkte und die
// JWKS-Adresse. Schlägt sie fehl (Zitadel gerade weg), versucht der nächste Login es erneut.
let discovered: Promise<client.Configuration> | undefined;

export function oidc(): Promise<client.Configuration> {
	const c = loadConfig();
	discovered ??= client
		.discovery(
			new URL(c.OIDC_ISSUER),
			c.OIDC_CLIENT_ID,
			undefined,
			// Wie die Zitadel-App eingerichtet ist (#6): Client-Secret per HTTP Basic
			client.ClientSecretBasic(c.OIDC_CLIENT_SECRET),
		)
		.catch((error: unknown) => {
			discovered = undefined;
			throw error;
		});
	return discovered;
}

// Muss exakt der Redirect-URI in der Zitadel-App entsprechen
export function redirectUri(): URL {
	return new URL("/auth/callback", loadConfig().PUBLIC_URL);
}

// Absolute Adresse hinter Caddy; die Anfrage selbst kennt nur den internen Port
export function publicUrl(path: string): URL {
	return new URL(path, loadConfig().PUBLIC_URL);
}
