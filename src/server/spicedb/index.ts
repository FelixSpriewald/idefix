import "server-only";
import { loadConfig } from "../config.ts";
import type { User } from "../session.ts";
import {
	atLeastAsFresh,
	createSpiceDb,
	minimizeLatency,
	object,
	type SpiceDb,
	subject,
	v1,
} from "./client.ts";

// Ein Client pro Prozess, erst beim ersten Zugriff (wie getDb, siehe nextjs.md)
const g = globalThis as { idefixSpiceDb?: SpiceDb };

function spicedb(): SpiceDb {
	const c = loadConfig();
	g.idefixSpiceDb ??= createSpiceDb(c.SPICEDB_ENDPOINT, c.SPICEDB_TOKEN);
	return g.idefixSpiceDb;
}

// Subject in SpiceDB: user:<sub> → Typ "user", ID "<sub>"
function userSubject(user: User) {
	return subject("user", user.sub);
}

// Hat diese Session selbst geschrieben, mindestens diesen Stand lesen, sonst Cache (ADR-0030/0031)
function consistency(user: User) {
	return user.zedToken ? atLeastAsFresh(user.zedToken) : minimizeLatency;
}

// Welche Gruppen darf dieser Mensch sehen? Ein Aufruf, SpiceDB liefert einen Strom von IDs.
export async function lookupGroupIds(user: User): Promise<string[]> {
	const results = await spicedb().promises.lookupResources(
		v1.LookupResourcesRequest.create({
			resourceObjectType: "group",
			permission: "view",
			subject: userSubject(user),
			consistency: consistency(user),
		}),
	);
	return results.map((r) => r.resourceObjectId);
}

// Darf dieser Mensch genau diese Gruppe sehen?
export function canViewGroup(user: User, id: string): Promise<boolean> {
	return check(user, object("group", id), "view");
}

// Darf er sie umbenennen und löschen? (manager oder Org-Admin)
export function canManageGroup(user: User, id: string): Promise<boolean> {
	return check(user, object("group", id), "manage");
}

// Darf er in dieser Org Gruppen anlegen? (Org-Admin)
export function canManageOrganization(
	user: User,
	organizationId: string,
): Promise<boolean> {
	return check(user, object("organization", organizationId), "manage");
}

async function check(
	user: User,
	resource: v1.ObjectReference,
	permission: string,
): Promise<boolean> {
	const result = await spicedb().promises.checkPermission(
		v1.CheckPermissionRequest.create({
			resource,
			permission,
			subject: userSubject(user),
			consistency: consistency(user),
		}),
	);
	return (
		result.permissionship ===
		v1.CheckPermissionResponse_Permissionship.HAS_PERMISSION
	);
}

// Für /readyz: antwortet SpiceDB binnen 1 s? (Schema lesen ist billig und braucht den Token)
export async function spicedbReady(): Promise<boolean> {
	try {
		await Promise.race([
			spicedb().promises.readSchema(v1.ReadSchemaRequest.create({})),
			new Promise((_, reject) =>
				setTimeout(() => reject(new Error("Timeout")), 1000),
			),
		]);
		return true;
	} catch {
		return false;
	}
}
