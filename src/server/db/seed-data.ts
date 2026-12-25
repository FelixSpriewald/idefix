// Beispielgruppen mit festen IDs (ID in Postgres = ID in SpiceDB). Genutzt von seed.ts und
// scripts/smoke.ts.
export const seedGroups = [
	{
		id: "01a2a9b2-900b-7299-97c6-a14f63cce93f",
		name: "Familie",
		description: "Familienmitglieder",
		inOrg: true,
	},
	{
		id: "01a2a9b2-900b-72a7-bb51-7e9f92d6b79d",
		name: "Freunde",
		description: "Enge Freunde",
		inOrg: true,
	},
	{
		// Bewusst ohne Tupel in SpiceDB: Niemand darf sie sehen (Nachweis #12)
		id: "01a2a9b2-900b-72b5-8f3e-3c1d9a6e4b20",
		name: "Ohne Rechte",
		description: "Keine Beziehung in SpiceDB, taucht in keiner Liste auf",
		inOrg: false,
	},
] as const;
