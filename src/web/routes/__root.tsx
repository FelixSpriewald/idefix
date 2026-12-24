import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

// Rahmen jeder Seite; <Outlet /> ist die Stelle, an der die aktuelle Seite erscheint
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
	{
		component: () => (
			<div className="min-h-screen bg-background text-foreground">
				<header className="border-b px-6 py-3 font-semibold">Idefix</header>
				<main className="p-6">
					<Outlet />
				</main>
			</div>
		),
	},
);
