import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { baseCookie, SESSION_COOKIE } from "@/lib/auth-cookies.ts";
import { getDb } from "./db/index.ts";
import { sessions } from "./db/schema.ts";

// Feste Laufzeit (ADR-0029); danach neuer Login über Zitadel
const LIFETIME_MS = 12 * 60 * 60 * 1000;

// In der DB steht nur der Hash: Ein DB-Auszug liefert keine gültigen Cookies
function hash(id: string): string {
	return createHash("sha256").update(id).digest("hex");
}

export type User = {
	// Subject für SpiceDB (#12)
	subject: `user:${string}`;
	sub: string;
	name: string;
	email: string;
	// Siehe sessions.zed_token
	zedToken: string | null;
};

// Neue Session nach erfolgreichem Login; liefert Cookie-Wert und Ablauf für die Antwort
export async function createSession(data: {
	sub: string;
	name: string;
	email: string;
	idToken: string;
}): Promise<{ id: string; expires: Date }> {
	const id = randomBytes(32).toString("base64url");
	const expires = new Date(Date.now() + LIFETIME_MS);
	await getDb()
		.insert(sessions)
		.values({ idHash: hash(id), ...data, expiresAt: expires });
	return { id, expires };
}

export function sessionCookie(id: string, expires: Date) {
	return { ...baseCookie, path: "/", expires, value: id, name: SESSION_COOKIE };
}

// Die eigentliche Prüfung (Data Access Layer): gibt es eine gültige Session zu diesem Cookie?
// cache(): innerhalb eines Renders nur eine DB-Abfrage, egal wie viele Komponenten fragen.
export const getSession = cache(async (): Promise<User | null> => {
	const id = (await cookies()).get(SESSION_COOKIE)?.value;
	if (!id) return null;
	const [row] = await getDb()
		.select()
		.from(sessions)
		.where(
			and(eq(sessions.idHash, hash(id)), gt(sessions.expiresAt, new Date())),
		);
	if (!row) return null;
	return {
		subject: `user:${row.sub}`,
		sub: row.sub,
		name: row.name,
		email: row.email,
		zedToken: row.zedToken,
	};
});

// Nach einem eigenen Schreibzugriff (Outbox-Job fertig): ab jetzt mindestens diesen Stand lesen
export async function rememberZedToken(token: string): Promise<void> {
	const id = (await cookies()).get(SESSION_COOKIE)?.value;
	if (!id) return;
	await getDb()
		.update(sessions)
		.set({ zedToken: token })
		.where(eq(sessions.idHash, hash(id)));
}

// Für Datenmodule und jede Server Action: ohne gültige Session zum Login
export async function requireUser(): Promise<User> {
	const user = await getSession();
	if (!user) redirect("/auth/login");
	return user;
}

// Logout: Zeile und Cookie löschen; liefert das ID-Token für den Logout bei Zitadel
export async function endSession(): Promise<string | null> {
	const store = await cookies();
	const id = store.get(SESSION_COOKIE)?.value;
	store.delete(SESSION_COOKIE);
	if (!id) return null;
	const [row] = await getDb()
		.delete(sessions)
		.where(eq(sessions.idHash, hash(id)))
		.returning({ idToken: sessions.idToken });
	return row?.idToken ?? null;
}
