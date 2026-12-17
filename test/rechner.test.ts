import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { PRUEF_SKRIPT, bewerte, rechnerPruefen, zerlege } from "../src/werkzeuge/rechner.js";
import { PI5, SshAttrappe } from "./attrappe.js";

const mit = (aenderung: Record<string, string>) => ({ ...zerlege(PI5), ...aenderung });

describe("bewerte", () => {
  it("Pi 5 mit 64 Bit: geeignet, install.sh empfohlen", () => {
    const b = bewerte(zerlege(PI5));
    expect(b.geeignet).toBe(true);
    expect(b.empfehlung).toBe("skript");
    expect(b.vorhanden).toBe("keine");
    expect(b.punkte.filter((p) => p.stand === "problem")).toEqual([]);
  });
  it("32-Bit-Pi: Problem mit klarer Abhilfe", () => {
    const b = bewerte(mit({ arch: "armv7l" }));
    expect(b.geeignet).toBe(false);
    expect(b.empfehlung).toBe("keine");
    expect(b.punkte.find((p) => p.name === "architektur")?.text).toMatch(/64-Bit neu aufspielen/);
  });
  it("alte Filmhort-Installation wird erkannt", () => {
    const b = bewerte(mit({ filmhort_programm: "/usr/local/bin/filmhort-server", filmhort_dienst: "active", port_8443: "belegt" }));
    expect(b.vorhanden).toBe("filmhort");
    expect(b.punkte.find((p) => p.name === "installation")?.text).toMatch(/Filmhort/);
    expect(b.punkte.find((p) => p.name === "port")?.stand).toBe("ok");
  });
  it("fremd belegter Port 8443 ist ein Hinweis", () => {
    expect(bewerte(mit({ port_8443: "belegt" })).punkte.find((p) => p.name === "port")?.stand).toBe("hinweis");
  });
  it("ohne systemd, mit Docker: Docker empfohlen", () => {
    const b = bewerte(mit({ systemd_laeuft: "nein", systemd: "", docker: "/usr/bin/docker" }));
    expect(b.empfehlung).toBe("docker");
  });
  it("zu wenig Platz ist ein Problem", () => {
    expect(bewerte(mit({ frei_var_lib_mb: "120" })).geeignet).toBe(false);
  });
  it("englisch", () => {
    expect(bewerte(mit({ arch: "armv7l" }), "en").punkte.find((p) => p.name === "architektur")?.text).toMatch(/Reinstall/);
  });
});

describe("rechnerPruefen", () => {
  it("fuehrt nur das lesende Pruefskript aus", async () => {
    const ssh = new SshAttrappe([[/kernel=/, { stdout: PI5 }]]);
    const r = await rechnerPruefen(ssh, { host: "raspberrypi.local", user: "pi" });
    expect(ssh.aufrufe).toHaveLength(1);
    expect(ssh.aufrufe[0].befehl).toBe(PRUEF_SKRIPT);
    expect(PRUEF_SKRIPT).not.toMatch(/sudo (?!-n true)/);
    expect(r.text).toMatch(/aarch64 \(64 Bit\)/);
    expect(r.text).toMatch(/Rueckfrage/);
  });
  it("Verbindungsfehler wird erklaert", async () => {
    const ssh = new SshAttrappe([[/./, { code: 255, stderr: "pi@x: Permission denied (publickey)." }]]);
    const r = await rechnerPruefen(ssh, { host: "x", user: "pi" });
    expect(r.befund).toBeUndefined();
    expect(r.text).toMatch(/ssh-copy-id/);
  });
  it("das Pruefskript ist gueltiges sh und laeuft lokal", () => {
    const aus = execFileSync("/bin/sh", ["-c", PRUEF_SKRIPT]).toString();
    const w = zerlege(aus);
    expect(w.kernel).toBeTruthy();
    expect(w.arch).toBeTruthy();
    expect(Object.keys(w)).toContain("port_8443");
  });
});
