# syntax=docker/dockerfile:1
# Idefix-Image (#13, ADR-0027). Multi-Arch ohne Emulation: Alles, was baut, läuft auf der
# Architektur des Build-Rechners ($BUILDPLATFORM); die letzte Stufe kopiert nur Dateien.
# Bauen: docker buildx build --secret id=npm_token,env=NODE_AUTH_TOKEN -t idefix .

ARG NODE_VERSION=26
ARG PNPM_VERSION=12.25.1

# ---- build: Abhängigkeiten, SPA bauen, Laufzeit-Pakete getrennt installieren ----
FROM --platform=$BUILDPLATFORM node:${NODE_VERSION}-slim AS build
ARG PNPM_VERSION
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
RUN pnpm build

# Nur Laufzeit-Pakete (dependencies), getrennt vom Build-Ordner
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN \
    --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    mkdir /prod && cp package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc /prod/ \
    && cd /prod && pnpm install --prod --frozen-lockfile

# ---- runtime: Zielarchitektur, nur COPY ----
FROM node:${NODE_VERSION}-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /prod/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/src/server ./src/server
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/dist/web ./dist/web
# Dateien gehören root, der Prozess läuft als node: Er kann seinen eigenen Code nicht ändern
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--import", "./src/server/telemetry.ts", "src/server/index.ts"]
