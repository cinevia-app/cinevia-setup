import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { install, plan } from "../src/tools/install.js";
import { InputError } from "../src/ssh.js";
import { CURRENT } from "../src/server-cli.js";
import { LEGACY_V1 } from "../src/legacy-v1/index.js";
import { FakeSsh } from "./fakes.js";
import { tr } from "../src/i18n.js";

const target = { host: "cinevia-pi", user: "user1" };
const I = CURRENT.install;

describe("plan", () => {
  it("script, dry run: install.sh in dry-run mode, without sudo", () => {
    const p = plan({ method: "script", dryRun: true, filmFolder: "/srv/films" });
    expect(p.command).toMatch(/releases\/latest\/download\/install\.sh/);
    expect(p.command).toContain(`${I.source} '/srv/films' ${I.dryRun}`);
    expect(p.command).not.toMatch(/sudo/);
  });
  it("script, real: sudo -n, non-interactive, no waiting for pairing", () => {
    const p = plan({ method: "script", dryRun: false, port: 9443 });
    expect(p.command).toContain(`set -- ${I.nonInteractive} ${I.pairingWait} 0 ${I.port} 9443;`);
    expect(p.command).toMatch(/sudo -n bash "\$t" "\$@"/);
    expect(p.command).not.toContain(I.dryRun + ";");
  });
  it("script: older install.sh gets the options of version 1.0", () => {
    const p = plan({ method: "script", dryRun: true, filmFolder: "/srv/films" });
    const L = LEGACY_V1.install;
    expect(p.command).toContain(`else set -- ${L.nonInteractive} ${L.pairingWait} 0 ${L.source} '/srv/films' ${L.dryRun}; fi`);
  });
  it("deb: matching package of the latest release, dry run with --simulate", () => {
    expect(plan({ method: "deb", dryRun: true }).command).toMatch(/apt-get install --simulate/);
    const real = plan({ method: "deb", dryRun: false }).command;
    expect(real).toMatch(/dpkg --print-architecture/);
    expect(real).toMatch(/sudo -n apt-get install -y/);
  });
  it("docker needs the film folder; current compose file, else the one of 1.0", () => {
    expect(() => plan({ method: "docker", dryRun: true })).toThrow(InputError);
    const p = plan({ method: "docker", dryRun: false, filmFolder: "/srv/films" });
    expect(p.command).toContain(`${CURRENT.compose.filmsVariable}='/srv/films' ${LEGACY_V1.compose.filmsVariable}='/srv/films' docker compose -f compose.yml up -d`);
    expect(p.command).toContain(CURRENT.compose.file);
    expect(p.command).toContain(LEGACY_V1.compose.file);
    expect(plan({ method: "docker", dryRun: true, filmFolder: "/srv/films" }).command).toMatch(/config --quiet/);
  });
  it("film folder: absolute paths only, special characters quoted safely", () => {
    expect(() => plan({ method: "script", dryRun: true, filmFolder: "films" })).toThrow(InputError);
    expect(() => plan({ method: "script", dryRun: true, filmFolder: "/a\nb" })).toThrow(InputError);
    const p = plan({ method: "script", dryRun: true, filmFolder: "/srv/x'; rm -rf / #" });
    expect(p.command).toContain(`${I.source} '/srv/x'\\''; rm -rf / #'`);
  });
  it("all commands are valid shell syntax", () => {
    for (const method of ["script", "deb", "docker"] as const) {
      for (const dryRun of [true, false]) {
        const c = plan({ method, dryRun, filmFolder: "/srv/Films of Anna's disk" }).command;
        execFileSync("/bin/sh", ["-n", "-c", c]);
      }
    }
  });
  it("script: the option set follows the downloaded install.sh", () => {
    // Run the selection part against two fake install.sh files and print the chosen arguments.
    const dir = mkdtempSync(join(tmpdir(), "cinevia-setup-"));
    const pick = plan({ method: "script", dryRun: true }).command.match(/if grep .*? fi/)![0];
    const run = (content: string) => {
      const f = join(dir, "install.sh");
      writeFileSync(f, content);
      return execFileSync("/bin/sh", ["-c", `t=${f}; ${pick}; printf '%s ' "$@"`]).toString().trim();
    };
    expect(run(`#   ${I.nonInteractive}   no questions\n`)).toBe(`${I.nonInteractive} ${I.pairingWait} 0 ${I.dryRun}`);
    expect(run(`#   ${LEGACY_V1.install.nonInteractive}\n`)).toBe(`${LEGACY_V1.install.nonInteractive} ${LEGACY_V1.install.pairingWait} 0 ${LEGACY_V1.install.dryRun}`);
  });
});

describe("install", () => {
  it("without approval only shows the plan, runs nothing", async () => {
    const ssh = new FakeSsh();
    const r = await install(ssh, { target, method: "script", dryRun: false, confirmed: false });
    expect(ssh.calls).toHaveLength(0);
    expect(r).toMatch(/Nothing executed yet/);
    expect(r).toMatch(/```sh\n.*install\.sh/);
    expect(r).toMatch(/Confirm first/);
  });
  it("dry run with approval: runs the dry run and reports success", async () => {
    const ssh = new FakeSsh([[/install\.sh/, { stdout: "== Cinevia: checking the system\nDry run: nothing changed.\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: true, confirmed: true });
    expect(ssh.calls).toHaveLength(1);
    expect(ssh.calls[0].command).toContain(I.dryRun);
    expect(r).toMatch(/Dry run succeeded/);
    expect(r).toMatch(/Dry run: nothing changed/);
  });
  it("sudo with password: command to run by hand, no password asked", async () => {
    const ssh = new FakeSsh([[/./, { code: 1, stderr: "sudo: a password is required\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: false, confirmed: true });
    expect(r).toMatch(/ssh -t user1@cinevia-pi '/);
    expect(r).toMatch(/neither knows nor asks/);
  });
  it("success: continue in the browser", async () => {
    const ssh = new FakeSsh([[/./, { stdout: "Installed.\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: false, confirmed: true });
    expect(r).toMatch(/Installed\. Next: open https:\/\/cinevia-pi:8443\/web\//);
  });
  it("German answer", async () => {
    const ssh = new FakeSsh([[/./, { stdout: "ok\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: false, confirmed: true }, "de");
    expect(r.startsWith(tr("de", "install.head", { target: "user1@cinevia-pi", method: "script" }))).toBe(true);
    expect(r).toContain("\n---\n" + tr("de", "confirm.text").split(":")[0] + ":");
  });
  it("failure is reported", async () => {
    const ssh = new FakeSsh([[/./, { code: 1, stderr: "Error: architecture armv7l is not supported\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: true, confirmed: true });
    expect(r).toMatch(/exit code 1/);
    expect(r).toMatch(/Did not succeed/);
  });
});

describe("other release source (CINEVIA_SETUP_URL)", () => {
  it("install.sh from there, passed on as --url", () => {
    const p = plan({ method: "script", dryRun: true }, "en", { CINEVIA_SETUP_URL: "https://mirror.example/cinevia/1.0.0/" });
    expect(p.command).toContain(`curl -fsSL -o "$t" 'https://mirror.example/cinevia/1.0.0/install.sh'`);
    expect(p.command).toContain(`${I.url} 'https://mirror.example/cinevia/1.0.0'`);
  });
  it("invalid addresses and deb are refused", () => {
    expect(() => plan({ method: "script", dryRun: true }, "en", { CINEVIA_SETUP_URL: "https://x/$(id)" })).toThrow(/invalid/);
    expect(() => plan({ method: "deb", dryRun: true }, "en", { CINEVIA_SETUP_URL: "https://x/y" })).toThrow(InputError);
  });
  it("404 is explained", async () => {
    const ssh = new FakeSsh([[/./, { code: 22, stderr: "curl: (22) The requested URL returned error: 404\n" }]]);
    const r = await install(ssh, { target, method: "script", dryRun: true, confirmed: true });
    expect(r).toMatch(/not published at this address yet/);
  });
});
