import { describe, expect, it } from "vitest";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { EingabeFehler, SystemSsh, befehlFuerNutzer, erklaereFehler, kuerzen, pruefeZiel, sq, sudoBrauchtPasswort } from "../src/ssh.js";

describe("pruefeZiel", () => {
  it("nimmt Namen, Adressen und Aliase", () => {
    for (const h of ["cinevia-pi", "raspberrypi.local", "192.168.1.20", "fe80::1%en0", "::1", "my_host"]) expect(pruefeZiel({ host: h }).host).toBe(h);
    expect(pruefeZiel({ host: "pi", user: "user1" }).user).toBe("user1");
    expect(pruefeZiel({ host: "pi", user: "" }).user).toBeUndefined();
  });
  it("lehnt Optionen und Shell-Zeichen ab", () => {
    for (const h of ["-oProxyCommand=touch /tmp/x", "pi;rm -rf /", "pi host", "", "a$(id)"]) expect(() => pruefeZiel({ host: h })).toThrow(EingabeFehler);
    for (const u of ["-l", "a b", "x;y", "root@pi"]) expect(() => pruefeZiel({ host: "pi", user: u })).toThrow(EingabeFehler);
  });
});

describe("sq", () => {
  it("quotet fuer die POSIX-Shell", () => {
    const s = `/srv/Filme von Anna's "Platte" $(id) \`x\``;
    expect(execFileSync("/bin/sh", ["-c", `printf '%s' ${sq(s)}`]).toString()).toBe(s);
  });
});

describe("SystemSsh", () => {
  it("ruft ssh mit BatchMode, ohne Passwortabfrage und mit -- vor dem Ziel", async () => {
    const d = mkdtempSync(join(tmpdir(), "cinevia-setup-"));
    const prog = join(d, "ssh");
    writeFileSync(prog, `#!/bin/sh\nfor a in "$@"; do printf '%s\\n' "$a"; done\necho fehler >&2\nexit 3\n`);
    chmodSync(prog, 0o755);
    const a = await new SystemSsh(prog).ausfuehren({ host: "cinevia-pi", user: "user1" }, "uname -m");
    expect(a.code).toBe(3);
    expect(a.stderr.trim()).toBe("fehler");
    const args = a.stdout.trim().split("\n");
    expect(args).toContain("BatchMode=yes");
    expect(args.slice(-3)).toEqual(["--", "user1@cinevia-pi", "uname -m"]);
  });
  it("meldet fehlendes ssh verstaendlich", async () => {
    const a = await new SystemSsh("/nicht/da/ssh").ausfuehren({ host: "cinevia-pi" }, "true");
    expect(a.code).toBe(127);
    expect(erklaereFehler(a)).toMatch(/ssh ist auf diesem Rechner nicht installiert/);
  });
  it("haelt das Zeitlimit ein", async () => {
    const d = mkdtempSync(join(tmpdir(), "cinevia-setup-"));
    const prog = join(d, "ssh");
    writeFileSync(prog, "#!/bin/sh\nexec sleep 5\n");
    chmodSync(prog, 0o755);
    const a = await new SystemSsh(prog).ausfuehren({ host: "cinevia-pi" }, "true", { zeitlimitMs: 200 });
    expect(a.code).not.toBe(0);
    expect(a.stderr).toMatch(/Zeitlimit/);
  });
});

describe("Fehlertexte", () => {
  it("erkennt die ueblichen ssh- und sudo-Fehler", () => {
    const f = (stderr: string) => erklaereFehler({ code: 255, stdout: "", stderr });
    expect(f("user1@cinevia-pi: Permission denied (publickey).")).toMatch(/ssh-copy-id/);
    expect(f("ssh: Could not resolve hostname x: nodename nor servname provided")).toMatch(/Rechnername nicht gefunden/);
    expect(f("ssh: connect to host x port 22: Connection refused")).toMatch(/raspi-config/);
    expect(f("sudo: a password is required")).toMatch(/Passwort/);
    expect(sudoBrauchtPasswort({ code: 1, stdout: "", stderr: "sudo: a password is required\n" })).toBe(true);
    expect(f("irgendwas")).toBeUndefined();
  });
  it("befehlFuerNutzer nutzt ssh -t und quotet", () => {
    expect(befehlFuerNutzer({ host: "pi", user: "u" }, "echo 'a'")).toBe(`ssh -t u@pi 'echo '\\''a'\\'''`);
  });
  it("kuerzt lange Ausgaben", () => {
    const s = Array.from({ length: 100 }, (_, i) => `z${i}`).join("\n");
    const k = kuerzen(s, 10).split("\n");
    expect(k[0]).toMatch(/90 Zeilen gekuerzt/);
    expect(k.at(-1)).toBe("z99");
  });
});
