import { v1 } from "@authzed/authzed-node";

// SpiceDB-Client (ADR-0013, ADR-0030), ohne server-only: Auch das Seed-Skript nutzt ihn.
// Klartext-gRPC: SpiceDB ist nur lokal bzw. im Docker-Netz erreichbar (127.0.0.1:50051, spicedb:50051).
export function createSpiceDb(endpoint: string, token: string) {
	return v1.NewClient(
		token,
		endpoint,
		v1.ClientSecurity.INSECURE_PLAINTEXT_CREDENTIALS,
	);
}

export type SpiceDb = ReturnType<typeof createSpiceDb>;

export function object(objectType: string, objectId: string) {
	return v1.ObjectReference.create({ objectType, objectId });
}

export function subject(objectType: string, objectId: string) {
	return v1.SubjectReference.create({ object: object(objectType, objectId) });
}

// SpiceDB-Standard: darf den Cache nutzen (Stand bis ~5 s alt, ADR-0030)
export const minimizeLatency = v1.Consistency.create({
	requirement: { oneofKind: "minimizeLatency", minimizeLatency: true },
});

// Mindestens der Stand dieses ZedTokens (nach eigenem Schreiben, ADR-0031)
export function atLeastAsFresh(token: string) {
	return v1.Consistency.create({
		requirement: {
			oneofKind: "atLeastAsFresh",
			atLeastAsFresh: v1.ZedToken.create({ token }),
		},
	});
}

export { v1 };
