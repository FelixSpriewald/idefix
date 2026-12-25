import { postgresReady } from "@/server/health.ts";

// Kann er arbeiten? Bei jeder Anfrage neu prüfen, nie beim Build.
export const dynamic = "force-dynamic";

export async function GET() {
	return (await postgresReady())
		? Response.json({ status: "ready", checks: { postgres: "ok" } })
		: Response.json(
				{ status: "unavailable", checks: { postgres: "error" } },
				{ status: 503 },
			);
}
