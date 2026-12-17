#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { erzeugeServer } from "./server.js";
import { VERSION } from "./konstanten.js";

const arg = process.argv[2];
if (arg === "--version" || arg === "-v") {
  console.log(VERSION);
} else if (arg === "--hilfe" || arg === "--help" || arg === "-h") {
  console.log(`cinevia-setup ${VERSION}: lokaler MCP-Server (stdio) fuer Installation und Ersteinrichtung von Cinevia.
Local MCP server (stdio) to install and set up Cinevia.

  claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup
  claude mcp add cinevia-setup -- npx -y github:cinevia-app/cinevia-setup

Werkzeuge / tools: erklaeren, rechner_pruefen, installieren, server_finden, koppeln_helfen, status, naechste_schritte
Keine Telemetrie. Spricht nur per ssh mit dem genannten Rechner und per Bonjour im lokalen Netz.`);
} else {
  const server = erzeugeServer();
  await server.connect(new StdioServerTransport());
}
