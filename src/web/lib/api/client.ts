import createFetchClient from "openapi-fetch";
import createClient from "openapi-react-query";
import type { paths } from "./schema.gen.ts";

// Typen kommen aus /openapi.json (pnpm api:types). Das Frontend importiert nichts aus dem Backend.
export const fetchClient = createFetchClient<paths>();
export const $api = createClient(fetchClient);
