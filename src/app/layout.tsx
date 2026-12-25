import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getSession } from "@/server/session.ts";
import { logout } from "./auth-actions.ts";
import "./globals.css";

export const metadata: Metadata = { title: "Idefix" };

// Rahmen jeder Seite (Server Component); {children} ist die Stelle, an der die Seite erscheint
export default async function RootLayout({
	children,
}: {
	children: ReactNode;
}) {
	const user = await getSession();
	return (
		<html lang="de">
			<body className="min-h-screen bg-background text-foreground">
				<header className="flex items-center justify-between border-b px-6 py-3">
					<span className="font-semibold">Idefix</span>
					{user && (
						<form action={logout} className="flex items-center gap-3 text-sm">
							<span title={user.email}>{user.name}</span>
							<Button type="submit" variant="outline" size="sm">
								Abmelden
							</Button>
						</form>
					)}
				</header>
				<main className="p-6">{children}</main>
			</body>
		</html>
	);
}
