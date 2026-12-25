import { NextResponse } from "next/server";
import * as client from "openid-client";
import { LOGIN_COOKIE, loginCookie } from "@/lib/auth-cookies.ts";
import { oidc, redirectUri } from "@/server/oidc.ts";

export const dynamic = "force-dynamic";

// Login starten (ADR-0029): Zufallswerte erzeugen, im login-Cookie merken, zu Zitadel umleiten
export async function GET() {
	const config = await oidc();
	// PKCE: Nur der Hash (challenge) geht an Zitadel, den Verifier zeigen wir erst beim Eintauschen
	const codeVerifier = client.randomPKCECodeVerifier();
	const state = client.randomState(); // gehört der Rücksprung zu diesem Login? (CSRF)
	const nonce = client.randomNonce(); // landet im ID-Token, bindet es an diesen Login
	const url = client.buildAuthorizationUrl(config, {
		redirect_uri: redirectUri().href,
		scope: "openid profile email",
		code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
		code_challenge_method: "S256",
		state,
		nonce,
	});
	const response = NextResponse.redirect(url);
	response.cookies.set(
		LOGIN_COOKIE,
		JSON.stringify({ state, nonce, codeVerifier }),
		loginCookie,
	);
	return response;
}
