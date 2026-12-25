import { object, type SpiceDb, subject, v1 } from "../spicedb/client.ts";
import type { SpicedbWriteJob, SpicedbWriteResult } from "./boss.ts";

// Job-Handler der Outbox (ADR-0031). Läuft mindestens einmal, evtl. öfter (at-least-once):
// Jeder Fall muss bei Wiederholung dasselbe Ergebnis liefern (idempotent).
export async function handleSpicedbWrite(
	spicedb: SpiceDb,
	job: SpicedbWriteJob,
): Promise<SpicedbWriteResult> {
	switch (job.kind) {
		case "group.created": {
			// TOUCH statt CREATE: Gibt es das Tupel schon (zweiter Lauf), ist das kein Fehler
			const res = await spicedb.promises.writeRelationships(
				v1.WriteRelationshipsRequest.create({
					updates: [
						v1.RelationshipUpdate.create({
							operation: v1.RelationshipUpdate_Operation.TOUCH,
							relationship: v1.Relationship.create({
								resource: object("group", job.groupId),
								relation: "organization",
								subject: subject("organization", job.organizationId),
							}),
						}),
					],
				}),
			);
			return { zedToken: tokenOf(res.writtenAt) };
		}
		case "group.deleted": {
			// Alles, was an der Gruppe hängt: group:<id>#… (organization, manager, member)
			await spicedb.promises.deleteRelationships(
				v1.DeleteRelationshipsRequest.create({
					relationshipFilter: v1.RelationshipFilter.create({
						resourceType: "group",
						optionalResourceId: job.groupId,
					}),
				}),
			);
			// … und wo die Gruppe Subjekt ist: organization:…#member@group:<id>#member
			const res = await spicedb.promises.deleteRelationships(
				v1.DeleteRelationshipsRequest.create({
					relationshipFilter: v1.RelationshipFilter.create({
						resourceType: "organization",
						optionalSubjectFilter: v1.SubjectFilter.create({
							subjectType: "group",
							optionalSubjectId: job.groupId,
						}),
					}),
				}),
			);
			// Nichts zu löschen ist kein Fehler: auch hier idempotent
			return { zedToken: tokenOf(res.deletedAt) };
		}
	}
}

function tokenOf(token: v1.ZedToken | undefined): string {
	if (!token) throw new Error("SpiceDB lieferte kein ZedToken");
	return token.token;
}
