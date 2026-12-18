import { describe, expect, it } from "vitest";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { tr } from "../src/i18n.js";
import { InputError, SystemSsh, commandForUser, explainError, notInstalled, sq, sudoNeedsPassword, truncate, validateTarget } from "../src/ssh.js";

describe("validateTarget", () => {
  it("accepts names, addresses and aliases", () => {
    for (const h of ["cinevia-pi", "raspberrypi.local", "192.168.1.20", "fe80::1%en0", "::1", "my_host"]) expect(validateTarget({ host: h }).host).toBe(h);
    expect(validateTarget({ host: "pi", user: "user1" }).user).toBe("user1");
    expect(validateTarget({ host: "pi", user: "" }).user).toBeUndefined();
  });
  it("refuses options and shell characters", () => {
    for (const h of ["-oProxyCommand=touch /tmp/x", "pi;rm -rf /", "pi host", "", "a$(id)"]) expect(() => validateTarget({ host: h })).toThrow(InputError);
    for (const u of ["-l", "a b", "x;y", "root@pi"]) expect(() => validateTarget({ host: "pi", user: u })).toThrow(InputError);
  });
  it("error text in both languages", () => {
    try { validateTarget({ host: "-x" }); } catch (e) {
      expect((e as InputError).message).toMatch(/^Invalid host/);
      expect((e as InputError).localized("de")).toBe(tr("de", "error.badHost", { host: '"-x"' }));
    }
  });
});

describe("sq", () => {
  it("quotes for the POSIX shell", () => {
    const s = `/srv/Films of Anna's "disk" $(id) \`x\``;
    expect(execFileSync("/bin/sh", ["-c", `printf '%s' ${sq(s)}`]).toString()).toBe(s);
  });
});

describe("SystemSsh", () => {
  it("calls ssh with BatchMode, no password prompt and -- before the target", async () => {
    const d = mkdtempSync(join(tmpdir(), "cinevia-setup-"));
    const prog = join(d, "ssh");
    writeFileSync(prog, `#!/bin/sh\nfor a in "$@"; do printf '%s\\n' "$a"; done\necho failure >&2\nexit 3\n`);
    chmodSync(prog, 0o755);
    const a = await new SystemSsh(prog).run({ host: "cinevia-pi", user: "user1" }, "uname -m");
    expect(a.code).toBe(3);
    expect(a.stderr.trim()).toBe("failure");
    const args = a.stdout.trim().split("\n");
    expect(args).toContain("BatchMode=yes");
    expect(args.slice(-3)).toEqual(["--", "user1@cinevia-pi", "uname -m"]);
  });
  it("explains a missing ssh", async () => {
    const a = await new SystemSsh("/does/not/exist/ssh").run({ host: "cinevia-pi" }, "true");
    expect(a.code).toBe(127);
    expect(explainError(a, "en")).toMatch(/ssh is not installed on this computer/);
  });
  it("keeps the time limit", async () => {
    const d = mkdtempSync(join(tmpdir(), "cinevia-setup-"));
    const prog = join(d, "ssh");
    writeFileSync(prog, "#!/bin/sh\nexec sleep 5\n");
    chmodSync(prog, 0o755);
    const a = await new SystemSsh(prog).run({ host: "cinevia-pi" }, "true", { timeoutMs: 200 });
    expect(a.code).not.toBe(0);
    expect(explainError(a, "en")).toMatch(/does not answer/);
  });
});

describe("error texts", () => {
  it("recognises the usual ssh and sudo errors", () => {
    const f = (stderr: string) => explainError({ code: 255, stdout: "", stderr }, "en");
    expect(f("user1@cinevia-pi: Permission denied (publickey).")).toMatch(/ssh-copy-id/);
    expect(f("ssh: Could not resolve hostname x: nodename nor servname provided")).toMatch(/Host name not found/);
    expect(f("ssh: connect to host x port 22: Connection refused")).toMatch(/raspi-config/);
    expect(f("sudo: a password is required")).toMatch(/password/);
    expect(sudoNeedsPassword({ code: 1, stdout: "", stderr: "sudo: a password is required\n" })).toBe(true);
    expect(f("something else")).toBeUndefined();
  });
  it("not installed", () => {
    expect(notInstalled({ code: 127, stdout: "", stderr: "bash: line 1: cinevia-server: command not found" })).toBe(true);
    expect(notInstalled({ code: 1, stdout: "", stderr: "cinevia-server: permission denied" })).toBe(false);
  });
  it("commandForUser uses ssh -t and quotes", () => {
    expect(commandForUser({ host: "pi", user: "u" }, "echo 'a'")).toBe(`ssh -t u@pi 'echo '\\''a'\\'''`);
  });
  it("shortens long output", () => {
    const s = Array.from({ length: 100 }, (_, i) => `z${i}`).join("\n");
    const k = truncate(s, 10).split("\n");
    expect(k[0]).toMatch(/90 lines cut/);
    expect(k.at(-1)).toBe("z99");
  });
});
