import { type NextRequest, NextResponse } from "next/server";
import * as client from "openid-client";
import { z } from "zod";
import { LOGIN_COOKIE, loginCookie } from "@/lib/auth-cookies.ts";
import { oidc, publicUrl } from "@/server/oidc.ts";
import { createSession, sessionCookie } from "@/server/session.ts";

export const dynamic = "force-dynamic";

const LoginState = z.object({
	state: z.string(),
	nonce: z.string(),
	codeVerifier: z.string(),
});

// Rücksprung von Zitadel (ADR-0029): Code eintauschen, prüfen, Session anlegen
export async function GET(request: NextRequest) {
	// 1. Zufallswerte von genau diesem Login-Start (Cookie, nur für diesen Pfad, 10 min)
	const raw = request.cookies.get(LOGIN_COOKIE)?.value;
	const login = raw ? LoginState.safeParse(JSON.parse(raw)) : null;
	if (!login?.success) return failed("Login-Start fehlt oder ist abgelaufen");

	try {
		const config = await oidc();
		// Hinter Caddy kennt die Anfrage nur den internen Port: öffentliche Adresse nachbauen
		const currentUrl = publicUrl(
			request.nextUrl.pathname + request.nextUrl.search,
		);
		// 2. Code + Verifier + Secret → Tokens. openid-client prüft state, nonce, Signatur (JWKS),
		//    iss, aud, exp; scheitert etwas, wirft es und es gibt keine Session.
		const tokens = await client.authorizationCodeGrant(config, currentUrl, {
			pkceCodeVerifier: login.data.codeVerifier,
			expectedState: login.data.state,
			expectedNonce: login.data.nonce,
			idTokenExpected: true,
		});
		const claims = tokens.claims();
		if (!claims || !tokens.id_token) return failed("Kein ID-Token");
		// 3. Name und E-Mail stehen bei Zitadel nicht im ID-Token, sondern kommen vom Userinfo-
		//    Endpunkt (#6). Das Access-Token wird danach verworfen.
		const info = await client.fetchUserInfo(
			config,
			tokens.access_token,
			claims.sub,
		);
		// 4. Session anlegen, Cookie setzen, Login-Cookie löschen
		const session = await createSession({
			sub: claims.sub,
			name: info.name ?? info.preferred_username ?? claims.sub,
			email: info.email ?? "",
			idToken: tokens.id_token,
		});
		const response = NextResponse.redirect(publicUrl("/groups"));
		response.cookies.set(sessionCookie(session.id, session.expires));
		response.cookies.set(LOGIN_COOKIE, "", { ...loginCookie, maxAge: 0 });
		return response;
	} catch (error) {
		console.error("Login fehlgeschlagen", error);
		return failed("Zitadel-Antwort ungültig");
	}
}

function failed(reason: string) {
	return new Response(
		`Login fehlgeschlagen: ${reason}. Neu versuchen: /auth/login`,
		{
			status: 400,
			headers: { "content-type": "text/plain; charset=utf-8" },
		},
	);
}
