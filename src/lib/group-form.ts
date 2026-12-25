import { formOptions } from "@tanstack/react-form-nextjs";
import { z } from "zod";

// Ein Schema für Browser und Server (ADR-0031): TanStack Form prüft damit beim Tippen, die
// Server Action prüft dasselbe noch einmal (der Browser ist nie vertrauenswürdig).
export const groupInput = z.object({
	name: z
		.string()
		.trim()
		.min(1, "Name fehlt")
		.max(100, "Höchstens 100 Zeichen"),
	description: z.string().trim().max(500, "Höchstens 500 Zeichen"),
});

export type GroupInput = z.infer<typeof groupInput>;

export const groupFormOpts = formOptions({
	defaultValues: { name: "", description: "" } as GroupInput,
});
