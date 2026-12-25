# syntax=docker/dockerfile:1
# Idefix-Image (#13, ADR-0027, ADR-0028). Multi-Arch ohne Emulation: Alles, was baut, läuft auf
# der Architektur des Build-Rechners ($BUILDPLATFORM); die letzte Stufe kopiert nur Dateien.
# Bauen: docker buildx build --secret id=npm_token,env=NODE_AUTH_TOKEN -t idefix .

ARG NODE_VERSION=26
ARG PNPM_VERSION=12.25.1

# ---- build: Abhängigkeiten installieren, Next bauen (output: standalone) ----
FROM --platform=$BUILDPLATFORM node:${NODE_VERSION}-slim AS build
ARG PNPM_VERSION
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@${PNPM_VERSION}
WORKDIR /app
# Token-Zeile ohne Token: pnpm liest NODE_AUTH_TOKEN erst beim Install (nur aus dem Secret)
RUN echo '//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}' > /root/.npmrc

# Erst nur die Paketdateien: Diese Schicht bleibt im Cache, solange sich keine Abhängigkeit ändert
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN \
    --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .
# Next sammelt in .next/standalone nur, was zur Laufzeit geladen wird (plus Migrations-Skript,
# outputFileTracingIncludes in next.config.ts). Der Build-Rechner ist meist amd64; Next-Server
# und Pakete sind reines JavaScript, laufen also auch auf arm64.
RUN pnpm build

# ---- runtime: Zielarchitektur, nur COPY ----
FROM node:${NODE_VERSION}-slim
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /app/.next/standalone ./
# Dateien für den Browser (JS, CSS) kopiert Next nicht nach standalone
COPY --from=build /app/.next/static ./.next/static
# Dateien gehören root, der Prozess läuft als node: Er kann seinen eigenen Code nicht ändern
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
