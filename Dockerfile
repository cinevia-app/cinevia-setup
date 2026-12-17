# syntax=docker/dockerfile:1
#
# cinevia-setup als Container (stdio): der MCP-Client startet ihn mit `docker run -i --rm ...`.
# Eintrag in der offiziellen MCP Registry (server.json, registryType oci); das Label unten ist der
# Besitznachweis. Bau mehrerer Architekturen: .github/workflows/release.yml (GHCR).
#
#   docker build -t cinevia-setup .
#   docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro cinevia-setup
#
# --network host: Bonjour/mDNS (server_finden) braucht das lokale Netz; ssh geht auch ohne.
# ~/.ssh nur lesend: Schluessel und ~/.ssh/config des Nutzers; neue Host-Schluessel merkt sich ssh dann nicht.

FROM node:22-alpine AS bau
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --ignore-scripts
COPY src ./src
RUN npx tsc -p tsconfig.json && chmod +x dist/index.js && npm prune --omit=dev

FROM node:22-alpine
LABEL io.modelcontextprotocol.server.name="io.github.cinevia-app/cinevia-setup"
RUN apk add --no-cache openssh-client
WORKDIR /app
COPY --from=bau /app/node_modules ./node_modules
COPY --from=bau /app/dist ./dist
COPY package.json LICENSE NOTICE README.md README.en.md ./
ENV NODE_ENV=production
USER node
ENTRYPOINT ["node", "/app/dist/index.js"]
