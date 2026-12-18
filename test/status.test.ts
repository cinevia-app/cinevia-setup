import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { parseDiagnosis, parseHealth, status, statusCommand, summarize } from "../src/tools/status.js";
import { DIAGNOSIS, FakeSsh } from "./fakes.js";
import { tr } from "../src/i18n.js";


const HEALTH_V2 = `{"status":"ok","version":"1.1.0","runtime_seconds":3600,"catalog_ready":true,"setup":"done"}\n@@url=https://127.0.0.1:8443/api/v2/health\n`;
const withHealth = (diag: string, health: string) => `${diag}\n@@cinevia-setup:health@@\n${health}`;

describe("parseDiagnosis", () => {
  it("reads the JSON, also with text before it", () => {
    const d = parseDiagnosis("Warning: xyz\n" + DIAGNOSIS);
    expect(d?.version).toBe("1.1.0");
    expect(d?.points).toHaveLength(3);
    expect(d?.points[1].nextStep).toMatch(/Grant access/);
  });
  it("no JSON", () => {
    expect(parseDiagnosis("bash: cinevia-server: command not found")).toBeUndefined();
    expect(parseDiagnosis("{broken")).toBeUndefined();
  });
});

describe("parseHealth", () => {
  it("API v2", () => {
    expect(parseHealth(HEALTH_V2)).toEqual({ api: "v2", status: "ok", version: "1.1.0", uptimeSeconds: 3600, setup: "done", reasons: [] });
  });
  it("no answer", () => {
    expect(parseHealth("")).toBeUndefined();
  });
});

describe("summarize", () => {
  it("problems first, then hints, with the next step", () => {
    const z = summarize(parseDiagnosis(DIAGNOSIS)!).split("\n");
    const prob = z.findIndex((l) => l.startsWith("PROB"));
    const hint = z.findIndex((l) => l.startsWith("HINT"));
    const ok = z.findIndex((l) => l.startsWith("ok"));
    expect(prob).toBeGreaterThan(0);
    expect(prob).toBeLessThan(hint);
    expect(hint).toBeLessThan(ok);
    expect(z[prob + 1]).toMatch(/-> Grant access/);
    expect(z.join("\n")).toMatch(/diagnose --report/);
  });
});

describe("statusCommand", () => {
  it("asks the v2 health endpoint first, then v1; valid shell", () => {
    const c = statusCommand();
    expect(c.indexOf("/api/v2/health")).toBeGreaterThan(0);
    expect(c.indexOf("/api/v2/health")).toBeLessThan(c.indexOf("/api/v1/"));
    expect(statusCommand(9443)).toContain("https://127.0.0.1:9443/api/v2/health");
    execFileSync("/bin/sh", ["-n", "-c", c]);
  });
});

describe("status", () => {
  it("runs diagnose --json and the health check, and summarizes", async () => {
    const ssh = new FakeSsh([[/diagnose --json/, { stdout: withHealth(DIAGNOSIS, HEALTH_V2) }]]);
    const r = await status(ssh, { host: "pi" });
    expect(ssh.calls[0].command).toBe(statusCommand());
    expect(r.diagnosis?.problems).toBe(1);
    expect(r.health?.api).toBe("v2");
    expect(r.text).toMatch(/1 problem\(s\), 1 hint\(s\)/);
    expect(r.text).toMatch(/API v2: status ok, version 1\.1\.0, running for 60 min/);
  });
  it("not installed", async () => {
    const ssh = new FakeSsh([[/./, { stdout: withHealth("", ""), stderr: "bash: line 1: cinevia-server: command not found" }]]);
    expect((await status(ssh, { host: "pi" })).text).toMatch(/not installed/);
  });
  it("Docker: no command on the host, but the API answers", async () => {
    const ssh = new FakeSsh([[/./, { stdout: withHealth("", HEALTH_V2), stderr: "bash: line 1: cinevia-server: command not found" }]]);
    const r = await status(ssh, { host: "nas" });
    expect(r.text).toMatch(/Docker\?/);
    expect(r.health?.status).toBe("ok");
  });
  it("German", async () => {
    const ssh = new FakeSsh([[/./, { stdout: withHealth(DIAGNOSIS, HEALTH_V2) }]]);
    expect((await status(ssh, { host: "pi" }, "de")).text).toContain(tr("de", "status.counts", { problems: 1, hints: 1 }));
  });
});

describe("statusCommand on a machine", () => {
  it("a current server answers on API v2", async () => {
    const { fakeBin } = await import("./shell-fakes.js");
    const health = HEALTH_V2.split("\n")[0];
    const bin = fakeBin({ "cinevia-server": `echo '${DIAGNOSIS}'`, curl: `echo '${health}'` });
    const r = bin.run(statusCommand());
    expect(r.calls.filter((c) => c.startsWith("curl"))).toHaveLength(1);
    const [diag, h] = r.stdout.split("@@cinevia-setup:health@@");
    expect(parseDiagnosis(diag)?.version).toBe("1.1.0");
    expect(parseHealth(h)?.api).toBe("v2");
  });
});
