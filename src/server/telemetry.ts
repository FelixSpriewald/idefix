// Wird per `node --import` VOR der App geladen (ADR-0016). Konfiguriert wird alles über
// OTEL_*-Variablen (.env.example).
import { register } from "import-in-the-middle/register-hooks.mjs";

// ESM-Hook (synchron, module.registerHooks): Ohne ihn sieht die Auto-Instrumentierung nur
// `require`, nicht `import`, und `node:http` (damit Hono) bliebe ohne Spans.
register();

// Startet das OpenTelemetry Node SDK mit den Auto-Instrumentierungen.
await import("@opentelemetry/auto-instrumentations-node/register");
