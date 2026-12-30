import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { FakeSsh } from "./fakes.js";
import { fakeBin } from "./shell-fakes.js";
import { help } from "../src/tools/help.js";
import { MAINTAIN, SERVICES, logs, logsCommand, maintain, maintainCommand, withoutSecrets } from "../src/tools/maintain.js";

const target = { host: "pi", user: "me" };
const none = { docker: "exit 1", systemctl: "exit 1", dpkg: "exit 1" };

describe("maintain", () => {
  it("shows every command first and runs nothing", async () => {
    for (const action of MAINTAIN) {
      const ssh = new FakeSsh();
      const t = await maintain(ssh, { target, action, port: 9443, confirmed: false });
      expect(ssh.calls).toHaveLength(0);
      expect(t, action).toMatch(/Nothing executed yet/);
    }
  });
  it("all commands are valid shell", () => {
    for (const c of [...MAINTAIN.map((a) => maintainCommand(a, 9443)), ...SERVICES.map((s) => logsCommand(s, 20))]) {
      const r = spawnSync("/bin/sh", ["-n", "-c", c]);
      expect(r.stderr.toString(), c).toBe("");
    }
  });
  it("restart: the service, or the container if there is one", () => {
    const service = fakeBin({ ...none, systemctl: "echo active", sleep: "" }).run(maintainCommand("restart"));
    expect(service.calls).toContain("systemctl restart cinevia-server");
    const docker = fakeBin({ ...none, docker: `case "$1" in ps) echo "db postgres:17"; echo "films-1 ghcr.io/cinevia-app/cinevia-server:2.1.0";; esac` }).run(maintainCommand("restart"));
    expect(docker.calls).toContain("docker restart films-1");
    expect(docker.calls.join()).not.toMatch(/systemctl/);
  });
  it("uninstall keeps the data unless asked otherwise", () => {
    const docker = { ...none, docker: `case "$1" in ps) echo "films-1 ghcr.io/cinevia-app/cinevia-server:latest";; inspect) echo cinevia;; esac` };
    expect(fakeBin(docker).run(maintainCommand("uninstall")).calls).toContain("docker compose -p cinevia down");
    expect(fakeBin(docker).run(maintainCommand("uninstall_with_data")).calls).toContain("docker compose -p cinevia down -v");
    const deb = { ...none, dpkg: "exit 0", "apt-get": "" };
    expect(fakeBin(deb).run(maintainCommand("uninstall")).calls).toContain("apt-get remove -y cinevia");
    expect(fakeBin(deb).run(maintainCommand("uninstall_with_data")).calls).toContain("apt-get purge -y cinevia");
  });
  it("a port outside the range is refused, sudo with a password is handed to the user", async () => {
    expect(() => maintainCommand("change_port", 80)).toThrow();
    expect(() => maintainCommand("change_port")).toThrow();
    const ssh = new FakeSsh([[/./, { code: 1, stderr: "sudo: a password is required" }]]);
    const t = await maintain(ssh, { target, action: "restart", confirmed: true });
    expect(t).toMatch(/ssh -t me@pi/);
    expect(t.split("own terminal:")[1]).not.toMatch(/sudo -n/);
  });
});

describe("logs", () => {
  it("blanks tokens, codes and one-time links", async () => {
    const line = 'token mh1_AbC-9_x code: 123456 https://pi:8443/web/#/login/geheim and film "2001"';
    expect(withoutSecrets(line)).toBe('token mh1_*** code: ****** https://pi:8443/web/#/login/*** and film "2001"');
    const t = await logs(new FakeSsh([[/journalctl/, { stdout: line }]]), target, "server", 20);
    expect(t).not.toMatch(/AbC|123456|geheim/);
  });
});

describe("help", () => {
  it("answers in both languages, names topics, admits gaps", () => {
    expect(help("en", "How must films be named?")).toMatch(/Title \(Year\)/);
    expect(help("de", "Wie müssen Filme heißen, damit sie erkannt werden?")).toMatch(/Titel \(Jahr\)/);
    expect(help("en", undefined, "change-port")).toMatch(/9443/);
    expect(help("en")).toMatch(/\*\*Playback\*\*/);
    expect(help("en", "xqzt vlorp")).toMatch(/nothing on this/);
    expect(help("en")).not.toMatch(/get_topic/);
  });
});
