import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { CHECK_SCRIPT, assess, checkMachine, parseValues } from "../src/tools/check-machine.js";
import { PI5, FakeSsh } from "./fakes.js";
import { tr } from "../src/i18n.js";

const with_ = (change: Record<string, string>) => ({ ...parseValues(PI5), ...change });

describe("assess", () => {
  it("Pi 5 with 64-bit OS: suitable, install.sh recommended", () => {
    const a = assess(parseValues(PI5));
    expect(a.suitable).toBe(true);
    expect(a.recommendation).toBe("script");
    expect(a.existing).toBe("none");
    expect(a.items.filter((p) => p.state === "problem")).toEqual([]);
  });
  it("32-bit Pi: problem with a clear remedy", () => {
    const a = assess(with_({ arch: "armv7l" }));
    expect(a.suitable).toBe(false);
    expect(a.recommendation).toBe("none");
    expect(a.items.find((p) => p.name === "architecture")?.text).toMatch(/Reinstall Raspberry Pi OS 64-bit/);
  });
  it("an installation under the former name is recognised", () => {
    const a = assess(with_({ legacy_binary: "/usr/local/bin/legacy-server", legacy_service: "active", port_8443: "in_use" }));
    expect(a.existing).toBe("legacy");
    expect(a.items.find((p) => p.name === "installation")?.text).toMatch(/Old installation named/);
    expect(a.items.find((p) => p.name === "port")?.state).toBe("ok");
  });
  it("port 8443 used by something else is a hint", () => {
    expect(assess(with_({ port_8443: "in_use" })).items.find((p) => p.name === "port")?.state).toBe("hint");
  });
  it("without systemd, with Docker: Docker recommended", () => {
    expect(assess(with_({ systemd_running: "no", systemd: "", docker: "/usr/bin/docker" })).recommendation).toBe("docker");
  });
  it("too little space is a problem", () => {
    expect(assess(with_({ free_var_lib_mb: "120" })).suitable).toBe(false);
  });
  it("German", () => {
    expect(assess(with_({ arch: "armv7l" }), "de").items.find((p) => p.name === "architecture")?.text).toBe(tr("de", "check.arch32", { arch: "armv7l" }));
  });
});

describe("checkMachine", () => {
  it("runs only the read-only check script", async () => {
    const ssh = new FakeSsh([[/kernel=/, { stdout: PI5 }]]);
    const r = await checkMachine(ssh, { host: "raspberrypi.local", user: "pi" });
    expect(ssh.calls).toHaveLength(1);
    expect(ssh.calls[0].command).toBe(CHECK_SCRIPT);
    expect(CHECK_SCRIPT).not.toMatch(/sudo (?!-n true)/);
    expect(r.text).toMatch(/aarch64 \(64-bit\)/);
    expect(r.text).toMatch(/Confirm first/);
  });
  it("connection error is explained", async () => {
    const ssh = new FakeSsh([[/./, { code: 255, stderr: "pi@x: Permission denied (publickey)." }]]);
    const r = await checkMachine(ssh, { host: "x", user: "pi" });
    expect(r.assessment).toBeUndefined();
    expect(r.text).toMatch(/ssh-copy-id/);
  });
  it("the check script is valid sh and runs locally", () => {
    const out = execFileSync("/bin/sh", ["-c", CHECK_SCRIPT]).toString();
    const w = parseValues(out);
    expect(w.kernel).toBeTruthy();
    expect(w.arch).toBeTruthy();
    expect(Object.keys(w)).toEqual(expect.arrayContaining(["port_8443", "legacy_binary", "legacy_service", "legacy_data"]));
  });
});
