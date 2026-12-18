# syntax=docker/dockerfile:1
#
# cinevia-setup as a container (stdio): the MCP client starts it with `docker run -i --rm ...`.
# Listed in the official MCP Registry (server.json, registryType oci); the label below proves ownership.
# Multi-architecture build: .github/workflows/release.yml (GHCR).
#
#   docker build -t cinevia-setup .
#   docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro cinevia-setup
#
# --network host: Bonjour/mDNS (find_servers) needs the local network; ssh works without it.
# ~/.ssh read only: the user's keys and ~/.ssh/config; ssh then does not remember new host keys.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --ignore-scripts
COPY src ./src
RUN npx tsc -p tsconfig.json && chmod +x dist/index.js && npm prune --omit=dev

FROM node:22-alpine
LABEL io.modelcontextprotocol.server.name="io.github.cinevia-app/cinevia-setup"
RUN apk add --no-cache openssh-client
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json LICENSE NOTICE README.md README.de.md ./
ENV NODE_ENV=production
USER node
ENTRYPOINT ["node", "/app/dist/index.js"]
