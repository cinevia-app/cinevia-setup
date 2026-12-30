import { describe, expect, it } from "vitest";
import { TOOL_NAMES } from "../src/server.js";
import { connect, textOf } from "./mcp-client.js";
import { tr } from "../src/i18n.js";

const GERMAN_NOTE = "\n---\n" + tr("de", "confirm.text").split(":")[0] + ":";
import { DIAGNOSIS, PI5, FakeSsh } from "./fakes.js";

describe("MCP server", () => {
  it("offers the eleven tools, described in English", async () => {
    const { client } = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual([...TOOL_NAMES]);
    expect(TOOL_NAMES).toEqual(["explain", "check_machine", "install", "find_servers", "pair_device", "status", "next_steps", "disc_guide", "help", "logs", "maintain"]);
    for (const t of tools) {
      expect(t.title).toBeTruthy();
      expect(t.description).toBeTruthy();
      expect(Object.keys((t.inputSchema.properties ?? {}) as object)).toContain("language");
    }
    expect(tools.find((t) => t.name === "maintain")!.annotations?.destructiveHint).toBe(true);
    expect(tools.find((t) => t.name === "install")!.annotations?.destructiveHint).toBe(true);
    expect(tools.find((t) => t.name === "check_machine")!.annotations?.readOnlyHint).toBe(true);
    expect(client.getInstructions()).toMatch(/Never ask for passwords/);
  });

  it("every tool ends with a confirm-first note, in both languages", async () => {
    const ssh = new FakeSsh([[/kernel=/, { stdout: PI5 }], [/diagnose/, { stdout: DIAGNOSIS }]]);
    const { client } = await connect(ssh);
    const calls: Array<[string, Record<string, unknown>]> = [
      ["explain", {}], ["check_machine", { host: "pi" }], ["install", { host: "pi" }], ["find_servers", { seconds: 1 }],
      ["pair_device", { host: "pi" }], ["status", { host: "pi" }], ["next_steps", { host: "pi" }],
      ["disc_guide", {}], ["help", { question: "How do I name films?" }], ["logs", { host: "pi" }], ["maintain", { host: "pi", action: "restart" }],
    ];
    expect(calls.map(([n]) => n)).toEqual([...TOOL_NAMES]);
    for (const [name, args] of calls) {
      const en = await client.callTool({ name, arguments: args });
      expect(en.isError, name).toBeFalsy();
      expect(textOf(en), name).toMatch(/---\nConfirm first: /);
      const de = await client.callTool({ name, arguments: { ...args, language: "de" } });
      expect(textOf(de), name).toContain(GERMAN_NOTE);
    }
  });

  it("install without details: default is a plan with dry run, nothing executed", async () => {
    const { client, ssh } = await connect();
    const r = await client.callTool({ name: "install", arguments: { host: "pi", user: "pi" } });
    expect(ssh.calls).toHaveLength(0);
    expect(textOf(r)).toMatch(/--dry-run|--probe/);
  });

  it("invalid input is reported as an error, without ssh", async () => {
    const { client, ssh } = await connect();
    const r = await client.callTool({ name: "check_machine", arguments: { host: "-oProxyCommand=id" } });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Invalid host/);
    const de = await client.callTool({ name: "check_machine", arguments: { host: "-oProxyCommand=id", language: "de" } });
    expect(textOf(de)).toBe(tr("de", "error.badHost", { host: JSON.stringify("-oProxyCommand=id") }));
    const d = await client.callTool({ name: "install", arguments: { host: "pi", method: "docker" } });
    expect(d.isError).toBe(true);
    expect(ssh.calls).toHaveLength(0);
  });

  it("next_steps contains config snippets for the server MCP", async () => {
    const { client } = await connect();
    const t = textOf(await client.callTool({ name: "next_steps", arguments: { host: "raspberrypi.local" } }));
    expect(t).toMatch(/claude mcp add --transport http cinevia https:\/\/raspberrypi\.local:8443\/mcp/);
    expect(t).toMatch(/\[mcp_servers\.cinevia\]/);
    expect(t).toMatch(/apps\.apple\.com\/app\/id\d+/);
    expect(t).not.toMatch(/id0000|placeholder/);
  });

  it("answers how to read each kind of disc, in both languages", async () => {
    const { client, ssh } = await connect();
    const must: Record<string, RegExp[]> = {
      overview: [/DVD/, /Blu-ray/, /LibreDrive/, /Xbox 360/, /rip\.sh/],
      dvd: [/libdvdcss/, /docs\/dvd\.md/],
      bluray: [/MakeMKV/, /docs\/blu-ray\.md/],
      uhd: [/LibreDrive/, /docs\/4k-uhd\.md/],
      hddvd: [/Xbox 360/, /HVDVD_TS/, /HD DVD\.mkv/, /1\.0\.1/, /docs\/hd-dvd\.md/],
      series: [/S01E01-E04/, /docs\/series\.md/],
      problems: [/Backup failed/, /docs\/checking\.md/],
    };
    for (const [disc, all] of Object.entries(must)) {
      for (const language of ["en", "de"]) {
        const t = textOf(await client.callTool({ name: "disc_guide", arguments: { disc, language } }));
        for (const m of all) expect(t, `${disc} ${language}`).toMatch(m);
        expect(t, `${disc} ${language}`).not.toMatch(/\{\w+\}/);
      }
    }
    expect(ssh.calls).toHaveLength(0);
  });

  it("remote access: the separate port, never 8443", async () => {
    const { client } = await connect();
    const t = textOf(await client.callTool({ name: "explain", arguments: { topic: "remote_access" } }));
    expect(t).toMatch(/48443/);
    expect(t).toMatch(/Never forward the normal port 8443/);
  });
});
