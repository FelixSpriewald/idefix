import "server-only";
import { loadConfig } from "../config.ts";
import type { User } from "../session.ts";
import {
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

// Welche Gruppen darf dieser Mensch sehen? Ein Aufruf, SpiceDB liefert einen Strom von IDs.
export async function lookupGroupIds(user: User): Promise<string[]> {
	const results = await spicedb().promises.lookupResources(
		v1.LookupResourcesRequest.create({
			resourceObjectType: "group",
			permission: "view",
			subject: userSubject(user),
			consistency: minimizeLatency,
		}),
	);
	return results.map((r) => r.resourceObjectId);
}

// Darf dieser Mensch genau diese Gruppe sehen?
export async function canViewGroup(user: User, id: string): Promise<boolean> {
	const result = await spicedb().promises.checkPermission(
		v1.CheckPermissionRequest.create({
			resource: object("group", id),
			permission: "view",
			subject: userSubject(user),
			consistency: minimizeLatency,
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
