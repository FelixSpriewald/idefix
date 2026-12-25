"use client";

import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
// Client Component: TanStack Table braucht Hooks (Zustand im Browser, z. B. später Sortieren).
// Bekommt die Daten als Props von der Server Component; importiert nichts aus src/server.
import Link from "next/link";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Group } from "@/server/groups.ts";

// Spalten und Features außerhalb der Komponente: stabil über Renders (TanStack Table v9)
const features = tableFeatures({});
const col = createColumnHelper<typeof features, Group>();
const columns = col.columns([
	col.accessor("name", {
		header: "Name",
		cell: (info) => (
			<Link href={`/groups/${info.row.original.id}`} className="underline">
				{info.getValue()}
			</Link>
		),
	}),
	col.accessor("description", { header: "Beschreibung" }),
	col.accessor("createdAt", {
		header: "Angelegt",
		cell: (info) => info.getValue().toLocaleDateString("de-DE"),
	}),
]);

export function GroupsTable({ groups }: { groups: Group[] }) {
	const table = useTable({ features, columns, data: groups });
	return (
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
	);
}
