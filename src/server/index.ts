import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createDb } from "./db/client.ts";

const config = loadConfig();
const { db, pool } = createDb(config.DATABASE_URL);
const app = createApp({ db });

if (config.NODE_ENV === "production") {
	// Im Betrieb liefert Hono die gebaute SPA aus; in der Entwicklung macht das Vite.
	app.use("/*", serveStatic({ root: "./dist/web" }));
	// SPA-Fallback: unbekannte Pfade (z. B. /groups/familie) bekommen index.html
	app.get("*", serveStatic({ path: "./dist/web/index.html" }));
}

const server = serve(
	{ fetch: app.fetch, hostname: config.HOST, port: config.PORT },
	(info) => console.log(`idefix hört auf http://${info.address}:${info.port}`),
);

// Sauber beenden: offene Requests fertig machen, dann DB-Verbindungen schließen
for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.on(signal, () =>
		server.close(() => pool.end().then(() => process.exit(0))),
	);
}
