import Link from "next/link";
import { notFound } from "next/navigation";
import { canCreateGroups } from "@/server/groups.ts";
import { createGroupAction } from "../actions.ts";
import { GroupForm } from "../group-form.tsx";

export const dynamic = "force-dynamic";

// Nur für Org-Admins (organization#manage). Andere bekommen 404 wie bei fremden Gruppen.
export default async function NewGroupPage() {
	if (!(await canCreateGroups())) notFound();
	return (
		<section className="flex flex-col gap-4">
			<Link href="/groups" className="text-sm text-muted-foreground">
				← Gruppen
			</Link>
			<h1 className="text-lg font-semibold">Neue Gruppe</h1>
			<GroupForm action={createGroupAction} submitLabel="Anlegen" />
		</section>
	);
}
