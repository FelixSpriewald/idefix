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
