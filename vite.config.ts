import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const web = fileURLToPath(new URL("./src/web", import.meta.url));
const backend = "http://127.0.0.1:3000";

export default defineConfig({
	root: web,
	plugins: [
		// Erzeugt aus den Dateien in routes/ den typsicheren Routenbaum (routeTree.gen.ts)
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
			routesDirectory: `${web}/routes`,
			generatedRouteTree: `${web}/routeTree.gen.ts`,
		}),
		react(),
		tailwindcss(),
	],
	resolve: { alias: { "@": web } },
	server: {
		host: "127.0.0.1",
		port: 5173,
		strictPort: true,
		// Vite lehnt fremde Host-Header ab (Schutz vor DNS-Rebinding); Caddy schickt diesen
		allowedHosts: ["idefix.local.spriewald.dev"],
		// Hot Reload läuft als WebSocket über Caddy (wss://…:443), nicht direkt auf 5173
		hmr: { clientPort: 443 },
		// Alles, was nicht Frontend ist, an Hono weiterreichen: eine Domain, kein CORS
		proxy: {
			"/api": backend,
			"/openapi.json": backend,
			"/healthz": backend,
			"/readyz": backend,
		},
	},
	build: { outDir: "../../dist/web", emptyOutDir: true },
});
