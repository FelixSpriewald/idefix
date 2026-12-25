"use client";

import {
	initialFormState,
	mergeForm,
	useForm,
	useStore,
	useTransform,
} from "@tanstack/react-form-nextjs";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
	type GroupInput,
	groupFormOpts,
	groupInput,
} from "@/lib/group-form.ts";
import type { createGroupAction } from "./actions.ts";

// Formular für Anlegen und Bearbeiten (ADR-0031). TanStack Form prüft beim Tippen mit dem
// Zod-Schema; abgeschickt wird ein normales <form action>, das auch ohne JavaScript geht.
// Fehler der Server-Prüfung kommen über useActionState zurück und werden eingemischt.
export function GroupForm({
	action,
	defaultValues,
	submitLabel,
}: {
	// Anlegen oder per .bind(null, id) gebundenes Bearbeiten: gleiche Signatur
	action: typeof createGroupAction;
	defaultValues?: GroupInput;
	submitLabel: string;
}) {
	const [state, formAction, pending] = useActionState(action, initialFormState);
	const form = useForm({
		...groupFormOpts,
		defaultValues: defaultValues ?? groupFormOpts.defaultValues,
		validators: { onChange: groupInput },
		transform: useTransform(
			// Nur einmischen, wenn der Server Werte zurückgibt (abgelehnte Prüfung). initialFormState hat
			// `values: undefined`, und mergeForm würde damit unsere Startwerte überschreiben
			// (Input wird unkontrolliert, React warnt).
			(base) => (state?.values ? mergeForm(base, state) : base),
			[state],
		),
	});
	const formErrors = useStore(form.store, (s) => s.errors);

	return (
		<form
			action={formAction}
			onSubmit={() => form.handleSubmit()}
			className="flex max-w-md flex-col gap-4"
		>
			<form.Field name="name">
				{(field) => (
					<div className="flex flex-col gap-1.5">
						<Label htmlFor={field.name}>Name</Label>
						<Input
							id={field.name}
							name={field.name}
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							aria-invalid={field.state.meta.errors.length > 0}
						/>
						<Errors errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>
			<form.Field name="description">
				{(field) => (
					<div className="flex flex-col gap-1.5">
						<Label htmlFor={field.name}>Beschreibung</Label>
						<Textarea
							id={field.name}
							name={field.name}
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							aria-invalid={field.state.meta.errors.length > 0}
						/>
						<Errors errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>
			<Errors errors={formErrors} />
			<form.Subscribe selector={(s) => s.canSubmit}>
				{(canSubmit) => (
					<Button type="submit" disabled={!canSubmit || pending}>
						{pending ? "Speichert …" : submitLabel}
					</Button>
				)}
			</form.Subscribe>
		</form>
	);
}

// Zod liefert Fehler-Objekte ({ message }), eigene Validatoren Strings
function Errors({ errors }: { errors: unknown[] }) {
	const messages = errors
		.flatMap((e) => (Array.isArray(e) ? e : [e]))
		.map((e) =>
			typeof e === "string" ? e : (e as { message?: string })?.message,
		)
		.filter(Boolean);
	if (messages.length === 0) return null;
	return <p className="text-sm text-destructive">{messages.join(", ")}</p>;
}
