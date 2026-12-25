import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { canEditGroup, getGroup } from "@/server/groups.ts";
import { deleteGroupAction, updateGroupAction } from "../actions.ts";
import { GroupForm } from "../group-form.tsx";

export const dynamic = "force-dynamic";

// Einzelseite (ADR-0030): CheckPermission im Datenmodul. Nicht erlaubt = nicht gefunden (404).
// Wer group#manage hat, sieht dazu Bearbeiten und Löschen (ADR-0031).
export default async function GroupPage({ params }: PageProps<"/groups/[id]">) {
	const { id } = await params;
	const group = await getGroup(id);
	if (!group) notFound();
	const canEdit = await canEditGroup(id);
	return (
		<section className="flex flex-col gap-4">
			<Link href="/groups" className="text-sm text-muted-foreground">
				← Gruppen
			</Link>
			<h1 className="text-lg font-semibold">{group.name}</h1>
			<p>{group.description}</p>
			<p className="text-sm text-muted-foreground">
				Angelegt am {group.createdAt.toLocaleDateString("de-DE")}
			</p>
			{canEdit && (
				<>
					<h2 className="font-medium">Bearbeiten</h2>
					<GroupForm
						action={updateGroupAction.bind(null, id)}
						defaultValues={{ name: group.name, description: group.description }}
						submitLabel="Speichern"
					/>
					<form action={deleteGroupAction.bind(null, id)}>
						<Button type="submit" variant="destructive">
							Gruppe löschen
						</Button>
					</form>
				</>
			)}
		</section>
	);
}
