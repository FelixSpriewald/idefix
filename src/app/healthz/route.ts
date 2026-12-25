// Lebt der Prozess? Keine Abhängigkeiten prüfen, sonst startet Docker bei einem DB-Ausfall neu.
export const dynamic = "force-dynamic";

export function GET() {
	return Response.json({ status: "ok" });
}
