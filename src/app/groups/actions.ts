"use server";

import {
	createServerValidate,
	ServerValidateError,
} from "@tanstack/react-form-nextjs";
import { redirect } from "next/navigation";
import { groupFormOpts, groupInput } from "@/lib/group-form.ts";
import { createGroup, deleteGroup, updateGroup } from "@/server/groups.ts";

// Server Actions für Gruppen (ADR-0028, ADR-0031). Dünn: prüfen, Datenmodul aufrufen, weiterleiten.
// Rechte prüft das Datenmodul. Wer hier trotzdem landet (Formular von Hand abgeschickt), bekommt
// die Fehlerseite (NotAllowedError, fail closed).

// Dasselbe Zod-Schema wie im Browser, hier gegen das abgeschickte FormData
const serverValidate = createServerValidate({
	...groupFormOpts,
	onServerValidate: groupInput,
});

async function validate(formData: FormData) {
	try {
		const raw = await serverValidate(formData);
		// Noch einmal parsen, damit trim() aus dem Schema greift
		return { ok: true as const, input: groupInput.parse(raw) };
	} catch (e) {
		if (e instanceof ServerValidateError) {
			return { ok: false as const, state: e.formState };
		}
		throw e;
	}
}

export async function createGroupAction(_prev: unknown, formData: FormData) {
	const v = await validate(formData);
	if (!v.ok) return v.state;
	const { id, visible } = await createGroup(v.input);
	// Job noch nicht durch (z. B. SpiceDB weg): Hinweis statt einer 404 auf die eigene Gruppe
	redirect(visible ? `/groups/${id}` : "/groups?wartet=1");
}

// id per .bind() aus der Server Component, nicht aus dem Formular (nicht manipulierbar)
export async function updateGroupAction(
	id: string,
	_prev: unknown,
	formData: FormData,
) {
	const v = await validate(formData);
	if (!v.ok) return v.state;
	await updateGroup(id, v.input);
	redirect(`/groups/${id}`);
}

export async function deleteGroupAction(id: string) {
	await deleteGroup(id);
	// Die Zeile ist weg, also ist die Gruppe sofort aus der Liste verschwunden, Job hin oder her
	redirect("/groups");
}
