import { sql } from "drizzle-orm";
import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Fachdaten einer Gruppe. Org-Zugehörigkeit, Mitglieder und Manager stehen NICHT hier,
// sondern als Beziehungen in SpiceDB (ADR-0013, ADR-0026). Die ID ist dieselbe wie dort.
export const groups = pgTable("groups", {
	// UUIDv7: von Postgres 18 erzeugt, zeitlich sortierbar
	id: uuid("id").primaryKey().default(sql`uuidv7()`),
	name: text("name").notNull(),
	description: text("description").notNull().default(""),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

export type GroupRow = typeof groups.$inferSelect;

// Login-Sessions (ADR-0029). Das Cookie enthält eine zufällige ID; hier steht nur ihr SHA-256-Hash,
// damit ein DB-Auszug keine gültigen Cookies liefert. Keine Access-/Refresh-Tokens: Idefix ruft
// Zitadel als Service-Account auf (ADR-0025). Identität bleibt in Zitadel (ADR-0012), Name und
// E-Mail sind nur eine Kopie für die Anzeige.
export const sessions = pgTable("sessions", {
	idHash: text("id_hash").primaryKey(),
	// Zitadel-Nutzer-ID; Subject für SpiceDB ist user:<sub> (#12)
	sub: text("sub").notNull(),
	name: text("name").notNull(),
	email: text("email").notNull(),
	// Nur für den Logout bei Zitadel (id_token_hint)
	idToken: text("id_token").notNull(),
	// Letztes ZedToken eigener Schreibzugriffe (ADR-0031): Lesen mit at_least_as_fresh, damit der
	// Anlegende seine Änderung sofort sieht. Leer = noch nichts geschrieben, minimize_latency.
	zedToken: text("zed_token"),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export type SessionRow = typeof sessions.$inferSelect;
