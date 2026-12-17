import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { installieren, plane } from "../src/werkzeuge/installieren.js";
import { EingabeFehler } from "../src/ssh.js";
import { SshAttrappe } from "./attrappe.js";

const ziel = { host: "cinevia-pi", user: "user1" };

describe("plane", () => {
  it("skript, Trockenlauf: install.sh --probe ohne sudo", () => {
    const p = plane({ art: "skript", trockenlauf: true, filmordner: "/srv/filme" });
    expect(p.befehl).toMatch(/releases\/latest\/download\/install\.sh/);
    expect(p.befehl).toMatch(/--probe/);
    expect(p.befehl).toMatch(/--quelle '\/srv\/filme'/);
    expect(p.befehl).not.toMatch(/sudo/);
  });
  it("skript, echt: sudo -n, ohne Rueckfragen, ohne Warten auf Kopplung", () => {
    const p = plane({ art: "skript", trockenlauf: false, port: 9443 });
    expect(p.befehl).toMatch(/sudo -n bash "\$t" --ohne-fragen --kopplung 0 --port 9443/);
    expect(p.befehl).not.toMatch(/--probe|--quelle/);
  });
  it("deb: passendes Paket der neuesten Freigabe, Trockenlauf mit --simulate", () => {
    expect(plane({ art: "deb", trockenlauf: true }).befehl).toMatch(/apt-get install --simulate/);
    const echt = plane({ art: "deb", trockenlauf: false }).befehl;
    expect(echt).toMatch(/dpkg --print-architecture/);
    expect(echt).toMatch(/sudo -n apt-get install -y/);
  });
  it("docker braucht den Filmordner", () => {
    expect(() => plane({ art: "docker", trockenlauf: true })).toThrow(EingabeFehler);
    const p = plane({ art: "docker", trockenlauf: false, filmordner: "/srv/filme" });
    expect(p.befehl).toMatch(/FILME='\/srv\/filme' docker compose -f compose\.beispiel\.yml up -d/);
    expect(plane({ art: "docker", trockenlauf: true, filmordner: "/srv/filme" }).befehl).toMatch(/config --quiet/);
  });
  it("Filmordner: nur absolute Pfade, Sonderzeichen sicher gequotet", () => {
    expect(() => plane({ art: "skript", trockenlauf: true, filmordner: "filme" })).toThrow(EingabeFehler);
    expect(() => plane({ art: "skript", trockenlauf: true, filmordner: "/a\nb" })).toThrow(EingabeFehler);
    const p = plane({ art: "skript", trockenlauf: true, filmordner: "/srv/x'; rm -rf / #" });
    expect(p.befehl).toContain(`--quelle '/srv/x'\\''; rm -rf / #'`);
  });
  it("alle Befehle sind gueltige Shell-Syntax", () => {
    for (const art of ["skript", "deb", "docker"] as const) {
      for (const trockenlauf of [true, false]) {
        const b = plane({ art, trockenlauf, filmordner: "/srv/Filme von Anna's Platte" }).befehl;
        execFileSync("/bin/sh", ["-n", "-c", b]);
      }
    }
  });
});

describe("installieren", () => {
  it("ohne Freigabe nur den Plan zeigen, nichts ausfuehren", async () => {
    const ssh = new SshAttrappe();
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: false, bestaetigt: false });
    expect(ssh.aufrufe).toHaveLength(0);
    expect(r).toMatch(/Noch nichts ausgefuehrt/);
    expect(r).toMatch(/```sh\n.*install\.sh/);
    expect(r).toMatch(/Rueckfrage/);
  });
  it("Trockenlauf mit Freigabe: fuehrt --probe aus und meldet Erfolg", async () => {
    const ssh = new SshAttrappe([[/--probe/, { stdout: "== Cinevia: System pruefen\nProbelauf: nichts geaendert.\n" }]]);
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: true, bestaetigt: true });
    expect(ssh.aufrufe).toHaveLength(1);
    expect(ssh.aufrufe[0].befehl).toMatch(/--probe/);
    expect(r).toMatch(/Trockenlauf gelungen/);
    expect(r).toMatch(/Probelauf: nichts geaendert/);
  });
  it("sudo mit Passwort: Befehl zum Selbst-Ausfuehren, kein Passwort erfragt", async () => {
    const ssh = new SshAttrappe([[/./, { code: 1, stderr: "sudo: a password is required\n" }]]);
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: false, bestaetigt: true });
    expect(r).toMatch(/ssh -t user1@cinevia-pi '/);
    expect(r).toMatch(/nicht erfragt/);
  });
  it("Erfolg: weiter im Browser", async () => {
    const ssh = new SshAttrappe([[/./, { stdout: "Installiert.\n" }]]);
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: false, bestaetigt: true }, "en");
    expect(r).toMatch(/Installed\. Next: open https:\/\/cinevia-pi:8443\/web\//);
  });
  it("Fehler wird gemeldet", async () => {
    const ssh = new SshAttrappe([[/./, { code: 1, stderr: "Fehler: Architektur armv7l wird nicht unterstuetzt\n" }]]);
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: true, bestaetigt: true });
    expect(r).toMatch(/Rueckgabewert 1/);
    expect(r).toMatch(/Nicht gelungen/);
  });
});

describe("andere Freigabe-Quelle (CINEVIA_SETUP_URL)", () => {
  it("install.sh von dort und --url weiterreichen", () => {
    const p = plane({ art: "skript", trockenlauf: true }, { CINEVIA_SETUP_URL: "https://spiegel.example/cinevia/1.0.0/" });
    expect(p.befehl).toContain(`curl -fsSL -o "$t" 'https://spiegel.example/cinevia/1.0.0/install.sh'`);
    expect(p.befehl).toContain(`--url 'https://spiegel.example/cinevia/1.0.0'`);
  });
  it("ungueltige Adressen und deb werden abgelehnt", () => {
    expect(() => plane({ art: "skript", trockenlauf: true }, { CINEVIA_SETUP_URL: "https://x/$(id)" })).toThrow(/ungueltig/);
    expect(() => plane({ art: "deb", trockenlauf: true }, { CINEVIA_SETUP_URL: "https://x/y" })).toThrow(EingabeFehler);
  });
  it("404 wird erklaert", async () => {
    const ssh = new SshAttrappe([[/./, { code: 22, stderr: "curl: (22) The requested URL returned error: 404\n" }]]);
    const r = await installieren(ssh, { ziel, art: "skript", trockenlauf: true, bestaetigt: true });
    expect(r).toMatch(/noch nicht veroeffentlicht/);
  });
});
