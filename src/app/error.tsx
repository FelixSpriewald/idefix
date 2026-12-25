"use client";

import { Button } from "@/components/ui/button";

// Fehlerseite für alle Seiten unter app/ (Next: error.tsx muss eine Client Component sein).
// Zeigt bewusst keine Details: Die stehen im Server-Log und im Trace.
export default function ErrorPage({
	retry,
}: {
	error: Error;
	retry: () => void;
}) {
	return (
		<section className="flex flex-col items-start gap-3">
			<h1 className="text-lg font-semibold">Etwas ist schiefgelaufen</h1>
			<p className="text-sm text-muted-foreground">
				Die Seite konnte nicht geladen werden. Läuft der Dienst nicht, zeigt
				Idefix lieber nichts als zu viel.
			</p>
			<Button onClick={() => retry()}>Neu laden</Button>
		</section>
	);
}
