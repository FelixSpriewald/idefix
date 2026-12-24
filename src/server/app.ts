import { Hono } from "hono";

export const app = new Hono();

// Lebt der Prozess? Keine Abhängigkeiten prüfen, sonst startet Docker bei einem DB-Ausfall neu.
app.get("/healthz", (c) => c.json({ status: "ok" }));

// Kann er arbeiten? Prüft später Postgres und SpiceDB (#10, #12).
app.get("/readyz", (c) => c.json({ status: "ready", checks: {} }));

app.get("/api/hello", (c) => c.json({ message: "Hallo von Idefix" }));
