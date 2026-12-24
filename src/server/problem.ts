import { z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

// RFC 9457 Problem Details: eine Form für jeden Fehler (ADR-0010)
export const Problem = z
	.object({
		type: z.string().openapi({ example: "about:blank" }),
		title: z.string().openapi({ example: "Not Found" }),
		status: z.number().int().openapi({ example: 404 }),
		detail: z.string().optional(),
		// nur bei 400: welche Felder ungültig sind
		errors: z
			.array(z.object({ path: z.string(), message: z.string() }))
			.optional(),
	})
	.openapi("Problem");

export type Problem = z.infer<typeof Problem>;

const titles: Record<number, string> = {
	400: "Bad Request",
	404: "Not Found",
	500: "Internal Server Error",
	503: "Service Unavailable",
};

export function problem<S extends ContentfulStatusCode>(
	c: Context,
	status: S,
	extra: Pick<Problem, "detail" | "errors"> = {},
) {
	const body: Problem = {
		type: "about:blank",
		title: titles[status] ?? "Error",
		status,
		...extra,
	};
	return c.json(body, status, { "Content-Type": "application/problem+json" });
}

export const problemResponse = (description: string) => ({
	description,
	content: { "application/problem+json": { schema: Problem } },
});
