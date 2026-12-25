import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { canCreateGroups, listGroups } from "@/server/groups.ts";
import { GroupsTable } from "./groups-table.tsx";

// Daten aus der DB: bei jeder Anfrage neu rendern, nicht beim Build (ADR-0028, kein Caching)
export const dynamic = "force-dynamic";

// Server Component: läuft nur auf dem Server, liest direkt über das Datenmodul.
// Der Browser bekommt fertiges HTML; kein Ladezustand, kein API-Aufruf.
export default async function GroupsPage({
	searchParams,
}: PageProps<"/groups">) {
	const [groups, canCreate, params] = await Promise.all([
		listGroups(),
		canCreateGroups(),
		searchParams,
	]);
	return (
		<section className="flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<h1 className="text-lg font-semibold">Gruppen</h1>
				{canCreate && (
					<Link href="/groups/new" className={buttonVariants({ size: "sm" })}>
						Neue Gruppe
					</Link>
				)}
			</div>
			{params.wartet && (
				// Outbox-Job noch nicht durch (ADR-0031): Gruppe ist gespeichert, Rechte folgen
				<p className="text-sm text-muted-foreground">
					Gruppe gespeichert, Rechte werden noch eingerichtet. Sie erscheint
					gleich.
				</p>
			)}
			<GroupsTable groups={groups} />
		</section>
	);
}
