import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { asc, eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { type GroupRow, groups } from "../db/schema.ts";
import { problem, problemResponse } from "../problem.ts";

// API-Vertrag: bewusst getrennt von der Tabelle (ADR-0026)
export const Group = z
	.object({
		id: z.uuid().openapi({ example: "01a2a9b2-900b-7299-97c6-a14f63cce93f" }),
		name: z.string().openapi({ example: "Familie" }),
		description: z.string(),
		createdAt: z.iso.datetime(),
		updatedAt: z.iso.datetime(),
	})
	.openapi("Group");

// Die eine Stelle, an der DB-Form zu API-Form wird; tsc prüft beide Seiten
function toApi(row: GroupRow): z.infer<typeof Group> {
	return {
		id: row.id,
		name: row.name,
		description: row.description,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

const listGroups = createRoute({
	method: "get",
	path: "/api/groups",
	operationId: "listGroups",
	tags: ["groups"],
	summary: "Gruppen auflisten",
	responses: {
		200: {
			description: "Alle Gruppen (ab #12 nur die, die ich sehen darf)",
			content: {
				"application/json": { schema: z.object({ items: z.array(Group) }) },
			},
		},
	},
});

const getGroup = createRoute({
	method: "get",
	path: "/api/groups/{id}",
	operationId: "getGroup",
	tags: ["groups"],
	summary: "Eine Gruppe lesen",
	request: {
		params: z.object({
			id: z.uuid().openapi({ param: { name: "id", in: "path" } }),
		}),
	},
	responses: {
		200: {
			description: "Die Gruppe",
			content: { "application/json": { schema: Group } },
		},
		400: problemResponse("Ungültige ID"),
		404: problemResponse("Gruppe gibt es nicht"),
	},
});

export function groupRoutes(db: Db) {
	return new OpenAPIHono()
		.openapi(listGroups, async (c) => {
			const rows = await db.select().from(groups).orderBy(asc(groups.name));
			return c.json({ items: rows.map(toApi) }, 200);
		})
		.openapi(getGroup, async (c) => {
			const { id } = c.req.valid("param");
			const [row] = await db.select().from(groups).where(eq(groups.id, id));
			if (!row)
				return problem(c, 404, { detail: `Gruppe ${id} gibt es nicht` });
			return c.json(toApi(row), 200);
		});
}
