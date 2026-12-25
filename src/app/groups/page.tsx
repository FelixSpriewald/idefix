import { listGroups } from "@/server/groups.ts";
import { GroupsTable } from "./groups-table.tsx";

// Daten aus der DB: bei jeder Anfrage neu rendern, nicht beim Build (ADR-0028, kein Caching)
export const dynamic = "force-dynamic";

// Server Component: läuft nur auf dem Server, liest direkt über das Datenmodul.
// Der Browser bekommt fertiges HTML; kein Ladezustand, kein API-Aufruf.
export default async function GroupsPage() {
	const groups = await listGroups();
	return (
		<section className="flex flex-col gap-4">
			<h1 className="text-lg font-semibold">Gruppen</h1>
			<GroupsTable groups={groups} />
		</section>
	);
}
