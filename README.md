# Idefix

Nutzer (Zitadel) und Rechte (SpiceDB) verwalten – erste App der Plattform und
Referenz-Implementierung. Beschreibung und Entscheidungen im Handbuch:
[docs/apps/idefix.md](https://github.com/FelixSpriewald/platform-handbook/blob/main/docs/apps/idefix.md),
ADR-0024, ADR-0025.

## Aufbau

```
src/server/   Hono-BFF (Node 26 führt .ts direkt aus)
  telemetry.ts  per --import vor der App: ESM-Hook + OpenTelemetry SDK
  config.ts     Zod-Schema für alle Umgebungsvariablen
  app.ts        /healthz, /readyz, /openapi.json, Problem Details
  api/          Routen mit Zod-Schemas (@hono/zod-openapi)
  db/           Drizzle-Schema, Client, Seed
drizzle/      Migrationen (SQL, committet)
  index.ts      Start, im Betrieb auch Auslieferung der SPA
src/web/      React-SPA (Vite, TanStack Router/Query, Tailwind, shadcn/ui)
  routes/       eine Datei pro Seite → routeTree.gen.ts (generiert)
  api/          openapi-fetch + openapi-react-query, schema.gen.ts (generiert)
  components/ui shadcn-Komponenten (kopierter Code, gehört uns)
```

## Entwickeln

Voraussetzung: `platform-infra` läuft (Caddy, Postgres, Zitadel, SpiceDB, lgtm).

```bash
export NODE_AUTH_TOKEN=$(gh auth token)   # @felixspriewald/* kommen von GitHub Packages
pnpm install
cp .env.example .env                       # DATABASE_URL: Passwort aus platform-infra/.env
pnpm db:migrate                            # Migrationen aus drizzle/ einspielen
pnpm db:seed                               # Beispielgruppen (idempotent)
pnpm dev                                   # Vite :5173 + Hono :3000
```

Aufruf über Caddy: <https://idefix.local.spriewald.dev>. Traces in Grafana unter Service `idefix`.

| Befehl        | Zweck                                                        |
| ------------- | ------------------------------------------------------------ |
| `pnpm dev`    | Vite (Hot Reload) und Hono (`node --watch`) parallel         |
| `pnpm build`  | SPA nach `dist/web`                                          |
| `pnpm start`  | Betrieb: Hono liefert `dist/web` aus (`NODE_ENV=production`) |
| `pnpm verify` | Lint + Typecheck, vor jedem Push                             |

UI-Komponente hinzufügen: `pnpm exec shadcn add <name>`, danach `pnpm exec biome check --write .`.

## CI und Image

- **PR:** Job `check` (Pflicht für `main`): `pnpm verify`, generierte Dateien aktuell, `pnpm build`.
- **main:** zusätzlich Image `ghcr.io/felixspriewald/idefix` für amd64 + arm64, Tags `sha-<kurz>`
  und `main`. Setup kommt aus `platform-libs/.github/actions/setup` (per SHA gepinnt).
- `main` ist geschützt: Änderungen nur per PR mit grünem `check`.

Lokal als Container (in `platform-infra`):

```bash
docker compose --profile apps up -d idefix   # migriert zuerst (idefix-migrate)
# Caddy auf den Container umschalten: IDEFIX_UPSTREAM=idefix:3000 in .env, dann
docker compose up -d caddy
```

`dependencies` enthält nur Pakete, die der Server zur Laufzeit lädt (sie landen im Image).
Frontend-Pakete gehören zu `devDependencies`; `pnpm verify` prüft das.
