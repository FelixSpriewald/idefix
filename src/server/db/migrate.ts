// Migrationen aus drizzle/ einspielen: lokal per `pnpm db:migrate`, im Betrieb als einmaliger
// Container vor dem App-Start (wie spicedb-migrate). drizzle-kit bleibt Entwicklungswerkzeug (generate).
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "./client.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");

const { db, pool } = createDb(url);
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("Migrationen eingespielt");
await pool.end();
