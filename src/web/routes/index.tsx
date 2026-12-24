import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({ component: Start });

function Start() {
	// TanStack Query: lädt, cacht und lädt neu; ab #10 mit typsicherem Client aus OpenAPI
	const hello = useQuery({
		queryKey: ["hello"],
		queryFn: async () => {
			const res = await fetch("/api/hello");
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return (await res.json()) as { message: string };
		},
	});

	return (
		<div className="flex flex-col items-start gap-4">
			<p className="text-sm text-muted-foreground">
				Backend sagt:{" "}
				{hello.data?.message ?? (hello.isError ? "nicht erreichbar" : "…")}
			</p>
			{/* Erste shadcn-Komponente: Code liegt in components/ui/button.tsx */}
			<Button onClick={() => hello.refetch()}>Neu laden</Button>
		</div>
	);
}
