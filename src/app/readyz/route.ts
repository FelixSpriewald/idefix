import { postgresReady } from "@/server/health.ts";
import { spicedbReady } from "@/server/spicedb/index.ts";

// Kann er arbeiten? Postgres und SpiceDB müssen antworten. Bei jeder Anfrage neu, nie beim Build.
export const dynamic = "force-dynamic";

export async function GET() {
	const [postgres, spicedb] = await Promise.all([
		postgresReady(),
		spicedbReady(),
	]);
	const checks = {
		postgres: postgres ? "ok" : "error",
		spicedb: spicedb ? "ok" : "error",
	};
	return postgres && spicedb
		? Response.json({ status: "ready", checks })
		: Response.json({ status: "unavailable", checks }, { status: 503 });
}
