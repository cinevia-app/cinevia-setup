import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/server.js";
import { FakeSsh } from "./fakes.js";

/** MCP client connected to the server in memory, with fake ssh and Bonjour. */
export async function connect(ssh = new FakeSsh()) {
  const server = createServer({ ssh, browser: { browse: async () => [] } });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, ssh };
}

export function textOf(r: Awaited<ReturnType<Client["callTool"]>>): string {
  return (r.content as Array<{ type: string; text: string }>).map((c) => c.text).join("\n");
}
