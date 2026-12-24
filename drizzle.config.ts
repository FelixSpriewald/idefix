import { defineConfig } from "drizzle-kit";

// drizzle-kit läuft außerhalb der App; .env selbst laden (Node-Bordmittel)
try {
	process.loadEnvFile();
} catch {
	// keine .env (z. B. in CI): Variablen kommen aus der Umgebung
}

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/server/db/schema.ts",
	out: "./drizzle",
	dbCredentials: { url: process.env.DATABASE_URL ?? "" },
	strict: true,
	verbose: true,
});
