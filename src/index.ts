#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TOOL_NAMES, createServer } from "./server.js";
import { VERSION } from "./constants.js";

const arg = process.argv[2];
if (arg === "--version" || arg === "-v") {
  console.log(VERSION);
} else if (arg === "--help" || arg === "-h") {
  console.log(`cinevia-setup ${VERSION}: local MCP server (stdio) to install and set up Cinevia.

  claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup
  claude mcp add cinevia-setup -- npx -y github:cinevia-app/cinevia-setup

Tools: ${TOOL_NAMES.join(", ")}
No telemetry. Talks only to the machine you name (ssh) and to the local network (Bonjour).`);
} else {
  const server = createServer();
  await server.connect(new StdioServerTransport());
}
