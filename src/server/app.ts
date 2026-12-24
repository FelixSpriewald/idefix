import { OpenAPIHono } from "@hono/zod-openapi";
import { sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { groupRoutes } from "./api/groups.ts";
import type { Db } from "./db/client.ts";
import { problem } from "./problem.ts";

export type Deps = { db: Db };

export function createApp({ db }: Deps) {
	const app = new OpenAPIHono({
		// Ungültige Eingaben (Zod) → 400 als Problem Details mit den betroffenen Feldern
		defaultHook: (result, c) => {
			if (!result.success) {
				return problem(c, 400, {
					detail: "Eingabe ungültig",
					errors: result.error.issues.map((i) => ({
						path: i.path.join("."),
						message: i.message,
					})),
				});
			}
		},
	});

	// Lebt der Prozess? Keine Abhängigkeiten prüfen, sonst startet Docker bei einem DB-Ausfall neu.
	app.get("/healthz", (c) => c.json({ status: "ok" }));

	// Kann er arbeiten? Postgres muss antworten (SpiceDB kommt mit #12).
	app.get("/readyz", async (c) => {
		try {
			await withTimeout(db.execute(sql`select 1`), 1000);
			return c.json({ status: "ready", checks: { postgres: "ok" } });
		} catch {
			return c.json(
				{ status: "unavailable", checks: { postgres: "error" } },
				503,
			);
		}
	});

	app.route("/", groupRoutes(db));

	// Die API beschreibt sich selbst (OpenAPI 3.1), für die SPA-Typen und später für Agents
	app.doc31("/openapi.json", {
		openapi: "3.1.0",
		info: { title: "Idefix API", version: "0.1.0" },
	});

	app.notFound((c) =>
		problem(c, 404, { detail: `${c.req.method} ${c.req.path}` }),
	);
	app.onError((err, c) => {
		if (err instanceof HTTPException) return err.getResponse();
		console.error(err);
		return problem(c, 500);
	});

	return app;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
	return Promise.race([
		promise,
		new Promise<never>((_, reject) =>
			setTimeout(() => reject(new Error("Timeout")), ms),
		),
	]);
}
