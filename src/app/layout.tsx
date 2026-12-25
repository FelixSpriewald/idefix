import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = { title: "Idefix" };

// Rahmen jeder Seite (Server Component); {children} ist die Stelle, an der die Seite erscheint
export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="de">
			<body className="min-h-screen bg-background text-foreground">
				<header className="border-b px-6 py-3 font-semibold">Idefix</header>
				<main className="p-6">{children}</main>
			</body>
		</html>
	);
}
