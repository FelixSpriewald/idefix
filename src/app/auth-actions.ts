"use server";

import { redirect } from "next/navigation";
import * as client from "openid-client";
import { oidc, publicUrl } from "@/server/oidc.ts";
import { endSession } from "@/server/session.ts";

// Server Action (ADR-0028, ADR-0029): Session löschen, dann auch bei Zitadel abmelden.
// Ohne den zweiten Schritt wäre man beim nächsten Login sofort wieder drin (Zitadel-Sitzung).
export async function logout() {
	const idToken = await endSession();
	if (!idToken) redirect("/auth/login");
	const url = client.buildEndSessionUrl(await oidc(), {
		id_token_hint: idToken,
		post_logout_redirect_uri: publicUrl("/").href,
	});
	redirect(url.href);
}
