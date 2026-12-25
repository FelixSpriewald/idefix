# Idefix

Nutzer (Zitadel) und Rechte (SpiceDB) verwalten – erste App der Plattform und
Referenz-Implementierung. Beschreibung und Entscheidungen im Handbuch:
[docs/apps/idefix.md](https://github.com/FelixSpriewald/platform-handbook/blob/main/docs/apps/idefix.md),
ADR-0024, ADR-0025, ADR-0028.

## Aufbau

Next.js 16 (App Router) mit Server Components und Server Actions ([ADR-0028](https://github.com/FelixSpriewald/platform-handbook/blob/main/docs/decisions/0028-nextjs-statt-hono-und-spa.md)).

```
src/app/          Seiten und Endpunkte (Ordner = URL)
  layout.tsx        Rahmen jeder Seite
  groups/           page.tsx (Server Component, liest DB), groups-table.tsx ("use client")
                    new/, [id]/, actions.ts (Server Actions), group-form.tsx (TanStack Form)
  healthz/ readyz/  Route Handlers für Docker und Caddy
  auth/login, auth/callback  Login über Zitadel (Route Handlers), Logout: auth-actions.ts
src/proxy.ts      ohne Session-Cookie → /auth/login (ohne DB, die echte Prüfung macht session.ts)
src/server/       nur Server (`import "server-only"`): Fachlogik, DB
  config.ts         Zod-Schema der Umgebungsvariablen
  groups.ts         Datenmodul: lesen, anlegen/löschen mit Outbox (ADR-0031), Rechte prüfen
  jobs/             pg-boss: Queue spicedb-write, Worker (im Next-Prozess), Job-Handler
  oidc.ts           openid-client: Discovery bei Zitadel, Redirect-URI
  session.ts        Sessions in Postgres: getSession, requireUser, endSession, ZedToken
  spicedb/          SpiceDB-Client: lookupGroupIds (LookupResources), canView/canManage (Check)
  db/               Drizzle: schema.ts, client.ts, migrate.ts, seed.ts
src/components/ui shadcn/ui-Komponenten (Code im Repo)
src/lib/group-form.ts   Zod-Schema der Gruppe, gilt im Browser und in der Action
src/instrumentation.ts  beim Start: Konfiguration prüfen, OpenTelemetry und Outbox-Worker starten
drizzle/          Migrationen (SQL, von drizzle-kit erzeugt, committet)
```

## Entwickeln

Voraussetzung: `platform-infra` läuft (Caddy, Postgres, Zitadel, SpiceDB, lgtm).

```bash
export NODE_AUTH_TOKEN=$(gh auth token)   # @felixspriewald/* kommen von GitHub Packages
pnpm install
cp .env.example .env                       # DATABASE_URL: Passwort aus platform-infra/.env
pnpm db:migrate                            # Migrationen aus drizzle/ einspielen
pnpm db:seed                               # Gruppen in Postgres + Org-Tupel in SpiceDB (idempotent)
pnpm dev                                   # Next auf 127.0.0.1:3000 (Turbopack, Hot Reload)
```

Aufruf über Caddy: <https://idefix.local.spriewald.dev>. Traces in Grafana unter Service `idefix`.

| Befehl        | Zweck                                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`    | Next-Dev-Server mit Hot Reload                                                |
| `pnpm build`  | `next build` nach `.next/` (inkl. `.next/standalone` fürs Image)              |
| `pnpm start`  | gebaute App lokal starten                                                     |
| `pnpm verify` | Abhängigkeits-Grenze, Lint, Typecheck, vor jedem Push                         |
| `pnpm smoke`  | Seitentest gegen den laufenden Server: Lese- und Schreibrechte mit Testnutzer |

Next-Telemetrie ist in allen Skripten und im Image aus (`NEXT_TELEMETRY_DISABLED=1`). `next dev`
fragt beim ersten Browser-Kontakt einmal `registry.npmjs.org` nach der neuesten Next-Version (nur
Dev, nicht abschaltbar, ADR-0028). Nicht `pnpm build` neben laufendem `pnpm dev` nutzen: beide
schreiben nach `.next/`.

UI-Komponente hinzufügen: `pnpm exec shadcn add <name>`, danach `pnpm exec biome check --write .`.

## CI und Image

- **PR:** Job `check` (Pflicht für `main`): `pnpm verify`, `pnpm build` (ohne `.env`).
- **main:** zusätzlich Image `ghcr.io/felixspriewald/idefix` für amd64 + arm64, Tags `sha-<kurz>`
  und `main`. Setup kommt aus `platform-libs/.github/actions/setup` (per SHA gepinnt).
- `main` ist geschützt: Änderungen nur per PR mit grünem `check`.

Lokal als Container (in `platform-infra`):

```bash
docker compose --profile apps up -d idefix   # migriert zuerst (idefix-migrate)
# Caddy auf den Container umschalten: IDEFIX_UPSTREAM=idefix:3000 in .env, dann
docker compose up -d caddy
```

Das Image enthält nur `.next/standalone` (Next sammelt die Laufzeit-Dateien) plus
`.next/static`, dazu das Migrations-Skript (`outputFileTracingIncludes`). `dependencies` listet
nur Laufzeit-Pakete, alles fürs Browser-Bundle steht in `devDependencies`; `pnpm verify` prüft das.
