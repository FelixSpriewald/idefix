import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-cookies.ts";

// Läuft vor jeder Anfrage (ADR-0029). Nur eine optimistische Prüfung ohne DB: Fehlt das Cookie,
// gleich zum Login. Ob die Session gültig ist, prüft getSession() nah an den Daten.
export function proxy(request: NextRequest) {
	if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
	const login = new URL("/auth/login", process.env.PUBLIC_URL);
	return NextResponse.redirect(login);
}

// Nicht für Login selbst, Health-Checks und Next-Dateien (JS, CSS, Bilder)
export const config = {
	matcher: ["/((?!auth/|healthz|readyz|_next/|favicon.ico).*)"],
};
