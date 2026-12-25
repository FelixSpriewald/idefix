// OpenTelemetry Node SDK (ADR-0016, ADR-0028), wie `auto-instrumentations-node/register`, aber
// als normaler Import, damit Next die Pakete ins Image (standalone) mitnimmt.
// Konfiguriert über OTEL_*-Variablen (.env.example): Endpoint, Service-Name, welche
// Instrumentierungen (OTEL_NODE_ENABLED_INSTRUMENTATIONS), welche Resource-Detektoren
// (OTEL_NODE_RESOURCE_DETECTORS, nur lokale, kein GCP-Metadaten-Aufruf).
import {
	getNodeAutoInstrumentations,
	getResourceDetectors,
} from "@opentelemetry/auto-instrumentations-node";
import { NodeSDK } from "@opentelemetry/sdk-node";

const sdk = new NodeSDK({
	instrumentations: getNodeAutoInstrumentations(),
	resourceDetectors: getResourceDetectors(),
});
sdk.start();

// Beim Beenden (docker stop) offene Spans noch abschicken
process.once("SIGTERM", () => {
	sdk.shutdown().catch(() => {});
});
