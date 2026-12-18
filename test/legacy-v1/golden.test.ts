/**
 * Golden tests: cinevia-setup keeps working with Cinevia server 1.0 and with clients of cinevia-setup 1.0.
 * wire-compat for server 1.0 / app build 18, remove after 2.0.0.
 */
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { parseLinks, parsePairings, pairDevice } from "../../src/tools/pair.js";
import { parseDiagnosis, parseHealth, status, summarize } from "../../src/tools/status.js";
import { CHECK_SCRIPT, assess, parseValues } from "../../src/tools/check-machine.js";
import { notInstalled } from "../../src/ssh.js";
import { LEGACY_TOOL_ALIASES, translateLegacyCall } from "../../src/legacy-v1/tool-aliases.js";
import { DIAGNOSIS_V1, HEALTH_V1, NONE_WAITING_V1, NOT_FOUND_DE, PAIRING_V1, WEB_LINK_V1 } from "./fixtures.js";
import { FakeSsh, PI5 } from "../fakes.js";
import { connect, textOf } from "../mcp-client.js";

describe("server 1.0 output", () => {
  it("pairing list of `kopplung`", () => {
    expect(parsePairings(PAIRING_V1)).toEqual([
      { device: `"Wohnzimmer" (Fernseher, tvOS 26.2)`, code: "381204", deviceId: "K7-XQ", validity: "noch 4 Minuten" },
      { device: `"iPhone" (Telefon)`, code: "902117", validity: "noch 45 Sekunden, schon freigegeben" },
    ]);
    expect(parsePairings(NONE_WAITING_V1)).toEqual([]);
  });
  it("one-time links of `web-link`", () => {
    expect(parseLinks(WEB_LINK_V1)).toEqual(["https://192.168.1.20:8443/web/#/anmelden/abc123XYZ", "https://raspberrypi.local:8443/web/#/anmelden/abc123XYZ"]);
  });
  it("pairDevice with an old server", async () => {
    const ssh = new FakeSsh([[/kopplung/, { stdout: PAIRING_V1 }]]);
    const r = await pairDevice(ssh, { host: "pi" }, "show", undefined, "de");
    expect(ssh.calls[0].command).toMatch(/else sudo -n cinevia-server kopplung; fi$/);
    expect(r).toMatch(/"Wohnzimmer" \(Fernseher, tvOS 26\.2\): Code 381 204, Kennung K7-XQ \(noch 4 Minuten\)/);
  });
  it("diagnosis JSON with German keys (camelCase and snake_case)", () => {
    const d = parseDiagnosis(DIAGNOSIS_V1)!;
    expect(d).toMatchObject({ version: "1.0.0", problems: 1, hints: 1, time: "2026-12-17T10:01:00Z" });
    expect(d.points.map((c) => c.state)).toEqual(["ok", "problem", "hint"]);
    expect(d.points[1].nextStep).toMatch(/Rechte geben/);
    expect(d.points[2].nextStep).toBe("sudo cinevia-server kopplung");
    expect(summarize(d)).toMatch(/PROB {2}ordner\/quelle_1/);
  });
  it("health of API v1, mapped to v2", () => {
    const h = parseHealth(`${HEALTH_V1}\n@@url=https://127.0.0.1:8443/api/v1/gesundheit\n`);
    expect(h).toEqual({ api: "v1", status: "limited", version: "1.0.0", uptimeSeconds: 120, setup: "open", reasons: ["space_low"] });
  });
  it("status of an old server: diagnosis plus v1 fallback note", async () => {
    const out = `${DIAGNOSIS_V1}\n@@cinevia-setup:health@@\n${HEALTH_V1}\n@@url=http://127.0.0.1:8443/api/v1/gesundheit\n`;
    const r = await status(new FakeSsh([[/./, { stdout: out }]]), { host: "pi" });
    expect(r.diagnosis?.version).toBe("1.0.0");
    expect(r.text).toMatch(/API v1: status limited/);
    expect(r.text).toMatch(/Setup not finished/);
    expect(r.text).toMatch(/old API v1/);
  });
  it("German system locale: 'Befehl nicht gefunden' means not installed", async () => {
    expect(notInstalled({ code: 127, stdout: "", stderr: NOT_FOUND_DE })).toBe(true);
    const r = await status(new FakeSsh([[/./, { code: 0, stderr: NOT_FOUND_DE }]]), { host: "cinevia-pi" });
    expect(r.text).toMatch(/not installed/);
  });
  it("installation under the former name (filmhort-server)", () => {
    const a = assess({ ...parseValues(PI5), legacy_binary: "/usr/local/bin/filmhort-server", legacy_service: "active", port_8443: "in_use" });
    expect(a.existing).toBe("legacy");
    expect(a.items.find((p) => p.name === "installation")?.text).toMatch(/Filmhort/);
    expect(CHECK_SCRIPT).toContain("command -v filmhort-server");
    expect(CHECK_SCRIPT).toContain("/var/lib/filmhort");
  });
});

describe("German tool names of cinevia-setup 1.0 (hidden aliases)", () => {
  it("are not listed", async () => {
    const { client } = await connect();
    const names = (await client.listTools()).tools.map((t) => t.name);
    for (const alias of Object.keys(LEGACY_TOOL_ALIASES).filter((a) => a !== "status")) expect(names).not.toContain(alias);
  });
  it("rewrites name, argument names and values", () => {
    const m = translateLegacyCall({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "installieren", arguments: { host: "pi", art: "skript", filmordner: "/srv/filme", trockenlauf: true, bestaetigt: false } } });
    expect(m).toEqual({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "install", arguments: { host: "pi", method: "script", film_folder: "/srv/filme", dry_run: true, confirmed: false, language: "de" } } });
    const s = translateLegacyCall({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "status", arguments: { host: "pi", sprache: "en" } } });
    expect(s).toMatchObject({ params: { name: "status", arguments: { host: "pi", language: "en" } } });
    const other = { jsonrpc: "2.0" as const, id: 3, method: "tools/list" };
    expect(translateLegacyCall(other)).toBe(other);
  });
  it("every alias works end to end, German by default", async () => {
    const ssh = new FakeSsh([[/kernel=/, { stdout: PI5 }], [/diagnose/, { stdout: DIAGNOSIS_V1 }], [/kopplung|pairing/, { stdout: PAIRING_V1 }]]);
    const { client } = await connect(ssh);
    const calls: Array<[string, Record<string, unknown>, RegExp]> = [
      ["erklaeren", { thema: "datenschutz" }, /^# Datenschutz/],
      ["erklaeren", { thema: "ueberblick", sprache: "en" }, /^# Cinevia in one sentence/],
      ["rechner_pruefen", { host: "pi" }, /aarch64 \(64 Bit\)/],
      ["installieren", { host: "pi", art: "skript", filmordner: "/srv/filme" }, /Noch nichts ausgeführt/],
      ["server_finden", { sekunden: 1 }, /Kein Cinevia-Server/],
      ["koppeln_helfen", { host: "pi", aktion: "zeigen" }, /Code 381 204/],
      ["koppeln_helfen", { host: "pi", aktion: "bestaetigen", code: "381204" }, /confirm 381204|bestaetigen 381204/],
      ["status", { host: "pi", sprache: "de" }, /1 Problem\(e\), 1 Hinweis\(e\)/],
      ["naechste_schritte", { host: "pi" }, /# Nächste Schritte/],
    ];
    for (const [name, args, expected] of calls) {
      const r = await client.callTool({ name, arguments: args });
      expect(r.isError, name).toBeFalsy();
      expect(textOf(r), name).toMatch(expected);
    }
  });
  it("legacy pairing and install commands stay valid shell", () => {
    execFileSync("/bin/sh", ["-n", "-c", "if cinevia-server pairing --help >/dev/null 2>&1; then sudo -n cinevia-server pairing; else sudo -n cinevia-server kopplung; fi"]);
  });
});

describe("commands on a machine with server 1.0", () => {
  it("fall back to the sub-commands of 1.0", async () => {
    const { fakeBin } = await import("../shell-fakes.js");
    const { pairCommand } = await import("../../src/tools/pair.js");
    const bin = fakeBin({ "cinevia-server": `case "$1" in kopplung) echo "${NONE_WAITING_V1.trim()}" ;; *) echo "Error: Unknown subcommand '$1'" >&2; exit 64 ;; esac` });
    const r = bin.run(pairCommand("show"));
    expect(r.calls).toEqual(["cinevia-server pairing --help", "sudo -n cinevia-server kopplung", "cinevia-server kopplung"]);
    expect(r.stdout.trim()).toBe(NONE_WAITING_V1.trim());
    expect(bin.run(pairCommand("confirm", "381 204")).calls).toContain("cinevia-server kopplung bestaetigen 381204");
  });
  it("status asks API v2, then v1", async () => {
    const { fakeBin } = await import("../shell-fakes.js");
    const { statusCommand, parseHealth } = await import("../../src/tools/status.js");
    const bin = fakeBin({
      "cinevia-server": `echo '${DIAGNOSIS_V1}'`,
      curl: `for u; do :; done\ncase "$u" in *gesundheit) echo '${HEALTH_V1}' ;; *) exit 22 ;; esac`,
    });
    const r = bin.run(statusCommand());
    expect(r.calls.filter((c) => c.startsWith("curl")).map((c) => c.split(" ").at(-1))).toEqual([
      "https://127.0.0.1:8443/api/v2/health", "http://127.0.0.1:8443/api/v2/health", "https://127.0.0.1:8443/api/v1/gesundheit",
    ]);
    expect(parseHealth(r.stdout.split("@@cinevia-setup:health@@")[1])?.api).toBe("v1");
    expect(parseDiagnosis(r.stdout.split("@@cinevia-setup:health@@")[0])?.version).toBe("1.0.0");
  });
});
