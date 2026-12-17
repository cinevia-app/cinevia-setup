import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { erzeugeServer } from "../src/server.js";
import { PI5, SshAttrappe } from "./attrappe.js";

async function verbinden(ssh = new SshAttrappe()) {
  const server = erzeugeServer({ ssh, suche: { suchen: async () => [] } });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, ssh };
}

function textVon(r: Awaited<ReturnType<Client["callTool"]>>): string {
  return (r.content as Array<{ type: string; text: string }>).map((c) => c.text).join("\n");
}

describe("MCP-Server", () => {
  it("bietet die sieben Werkzeuge, zweisprachig beschrieben", async () => {
    const { client } = await verbinden();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(["erklaeren", "rechner_pruefen", "installieren", "server_finden", "koppeln_helfen", "status", "naechste_schritte"]);
    for (const t of tools) {
      expect(t.description).toMatch(/\n\nEN: /);
      expect(t.title).toMatch(/ \/ /);
    }
    const inst = tools.find((t) => t.name === "installieren")!;
    expect(inst.annotations?.destructiveHint).toBe(true);
    expect(tools.find((t) => t.name === "rechner_pruefen")!.annotations?.readOnlyHint).toBe(true);
    expect(client.getInstructions()).toMatch(/Nie Passwoerter erfragen/);
  });

  it("jedes Werkzeug endet mit einem Rueckfrage-Hinweis", async () => {
    const ssh = new SshAttrappe([[/kernel=/, { stdout: PI5 }], [/diagnose/, { stdout: '{"punkte":[]}' }]]);
    const { client } = await verbinden(ssh);
    const aufrufe: Array<[string, Record<string, unknown>]> = [
      ["erklaeren", {}], ["rechner_pruefen", { host: "pi" }], ["installieren", { host: "pi" }], ["server_finden", { sekunden: 1 }],
      ["koppeln_helfen", { host: "pi" }], ["status", { host: "pi" }], ["naechste_schritte", { host: "pi" }],
    ];
    for (const [name, args] of aufrufe) {
      const r = await client.callTool({ name, arguments: args });
      expect(r.isError, name).toBeFalsy();
      expect(textVon(r), name).toMatch(/---\nRueckfrage: /);
    }
    const en = await client.callTool({ name: "erklaeren", arguments: { sprache: "en", thema: "ueberblick" } });
    expect(textVon(en)).toMatch(/Confirm first:/);
  });

  it("installieren ohne Angaben: Standard ist Plan mit Trockenlauf, nichts ausgefuehrt", async () => {
    const { client, ssh } = await verbinden();
    const r = await client.callTool({ name: "installieren", arguments: { host: "pi", user: "pi" } });
    expect(ssh.aufrufe).toHaveLength(0);
    expect(textVon(r)).toMatch(/--probe/);
  });

  it("ungueltige Eingaben werden als Fehler gemeldet, ohne ssh", async () => {
    const { client, ssh } = await verbinden();
    const r = await client.callTool({ name: "rechner_pruefen", arguments: { host: "-oProxyCommand=id" } });
    expect(r.isError).toBe(true);
    expect(textVon(r)).toMatch(/Ungueltiger Rechnername/);
    const d = await client.callTool({ name: "installieren", arguments: { host: "pi", art: "docker" } });
    expect(d.isError).toBe(true);
    expect(ssh.aufrufe).toHaveLength(0);
  });

  it("naechste_schritte enthaelt Konfig-Schnipsel fuer den Server-MCP", async () => {
    const { client } = await verbinden();
    const t = textVon(await client.callTool({ name: "naechste_schritte", arguments: { host: "raspberrypi.local" } }));
    expect(t).toMatch(/claude mcp add --transport http cinevia https:\/\/raspberrypi\.local:8443\/mcp/);
    expect(t).toMatch(/\[mcp_servers\.cinevia\]/);
    expect(t).toMatch(/apps\.apple\.com/);
  });
});
