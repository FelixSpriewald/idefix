import { createFileRoute } from "@tanstack/react-router";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { $api } from "@/lib/api/client.ts";
import type { components } from "@/lib/api/schema.gen.ts";

export const Route = createFileRoute("/groups")({ component: Groups });

type Group = components["schemas"]["Group"];

// Spalten und Features außerhalb der Komponente: stabil über Renders (TanStack Table v9)
const features = tableFeatures({});
const col = createColumnHelper<typeof features, Group>();
const columns = col.columns([
	col.accessor("name", { header: "Name" }),
	col.accessor("description", { header: "Beschreibung" }),
	col.accessor("createdAt", {
		header: "Angelegt",
		cell: (info) => new Date(info.getValue()).toLocaleDateString("de-DE"),
	}),
]);
const empty: Group[] = [];

function Groups() {
	// Typsicher: Pfad und Antwort kommen aus der OpenAPI; Tippfehler scheitern beim Typecheck
	const { data, isPending, error } = $api.useQuery("get", "/api/groups");
	const table = useTable({ features, columns, data: data?.items ?? empty });

	if (isPending) return <p className="text-sm text-muted-foreground">Lade …</p>;
	if (error)
		return <p className="text-sm text-destructive">Gruppen nicht ladbar.</p>;

	return (
		<section className="flex flex-col gap-4">
			<h1 className="text-lg font-semibold">Gruppen</h1>
			<Table>
				<TableHeader>
					{table.getHeaderGroups().map((group) => (
						<TableRow key={group.id}>
							{group.headers.map((header) => (
								<TableHead key={header.id}>
									{header.isPlaceholder ? null : (
										<table.FlexRender header={header} />
									)}
								</TableHead>
							))}
						</TableRow>
					))}
				</TableHeader>
				<TableBody>
					{table.getRowModel().rows.map((row) => (
						<TableRow key={row.id}>
							{row.getAllCells().map((cell) => (
								<TableCell key={cell.id}>
									<table.FlexRender cell={cell} />
								</TableCell>
							))}
						</TableRow>
					))}
				</TableBody>
			</Table>
		</section>
	);
}
