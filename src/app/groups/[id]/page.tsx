import Link from "next/link";
import { notFound } from "next/navigation";
import { getGroup } from "@/server/groups.ts";

export const dynamic = "force-dynamic";

// Einzelseite (ADR-0030): CheckPermission im Datenmodul. Nicht erlaubt = nicht gefunden (404).
export default async function GroupPage({ params }: PageProps<"/groups/[id]">) {
	const { id } = await params;
	const group = await getGroup(id);
	if (!group) notFound();
	return (
		<section className="flex flex-col gap-2">
			<Link href="/groups" className="text-sm text-muted-foreground">
				← Gruppen
			</Link>
			<h1 className="text-lg font-semibold">{group.name}</h1>
			<p>{group.description}</p>
			<p className="text-sm text-muted-foreground">
				Angelegt am {group.createdAt.toLocaleDateString("de-DE")}
			</p>
		</section>
	);
}
