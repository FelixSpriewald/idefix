// Cookie-Namen und -Optionen für den Login (ADR-0029). Kein server-only: proxy.ts braucht die
// Namen auch. Inhalte (IDs, PKCE-Werte) entstehen nur auf dem Server.

// Zufällige Session-ID (256 Bit); die Daten liegen in Postgres
export const SESSION_COOKIE = "session";
// state, nonce, code_verifier für genau einen Login-Versuch
export const LOGIN_COOKIE = "login";

// HttpOnly: kein JavaScript kann es lesen. Secure: nur über HTTPS. SameSite=Lax: bei fremden
// POSTs nicht mitgeschickt (CSRF), bei normaler Navigation (Rücksprung von Zitadel) schon.
export const baseCookie = {
	httpOnly: true,
	secure: true,
	sameSite: "lax",
} as const;

export const loginCookie = {
	...baseCookie,
	path: "/auth/callback",
	maxAge: 10 * 60,
} as const;
