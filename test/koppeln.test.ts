import { describe, expect, it } from "vitest";
import { koppelBefehl, koppelnHelfen, zerlegeKopplungen, zerlegeLinks } from "../src/werkzeuge/koppeln.js";
import { EingabeFehler } from "../src/ssh.js";
import { SshAttrappe } from "./attrappe.js";

// Wortlaut wie KopplungBefehl.text im Server-Repo (Kopplung+Befehl.swift)
const ZWEI = `2 Geraete moechten sich koppeln:

  "Wohnzimmer" (Fernseher, tvOS 26.2)
    Code:     381 204
    Kennung:  K7-XQ  (zeigt das Geraet eine Kennung, muss sie gleich sein)
    Gueltig:  noch 4 Minuten

  "iPhone" (Telefon)
    Code:     902 117
    Gueltig:  noch 45 Sekunden, schon freigegeben

So geht es weiter:
  - den Code am Geraet eingeben, oder
  - hier freigeben (das Geraet koppelt sich dann selbst):
      sudo cinevia-server kopplung bestaetigen 381204
Ein unbekanntes Geraet? Nichts tun, die Anfrage verfaellt nach 5 Minuten.`;

const LINK = `Diesen Link im Browser oeffnen (gilt 15 Minuten und nur einmal):

  https://192.168.1.20:8443/web/#/anmelden/abc123XYZ

Geht er nicht, einer von diesen:
  https://raspberrypi.local:8443/web/#/anmelden/abc123XYZ`;

describe("Ausgaben des Servers lesen", () => {
  it("wartende Kopplungen", () => {
    expect(zerlegeKopplungen(ZWEI)).toEqual([
      { geraet: `"Wohnzimmer" (Fernseher, tvOS 26.2)`, code: "381204", kennung: "K7-XQ", gueltig: "noch 4 Minuten" },
      { geraet: `"iPhone" (Telefon)`, code: "902117", gueltig: "noch 45 Sekunden, schon freigegeben" },
    ]);
    expect(zerlegeKopplungen("Gerade wartet kein Geraet auf die Kopplung.")).toEqual([]);
  });
  it("web-link", () => {
    expect(zerlegeLinks(LINK)).toEqual(["https://192.168.1.20:8443/web/#/anmelden/abc123XYZ", "https://raspberrypi.local:8443/web/#/anmelden/abc123XYZ"]);
  });
});

describe("koppelBefehl", () => {
  it("baut die Befehle, Code nur sechs Ziffern", () => {
    expect(koppelBefehl("zeigen")).toBe("sudo -n cinevia-server kopplung");
    expect(koppelBefehl("warten")).toBe("sudo -n cinevia-server kopplung --warten");
    expect(koppelBefehl("web-link")).toBe("sudo -n cinevia-server web-link");
    expect(koppelBefehl("bestaetigen", "381 204")).toBe("sudo -n cinevia-server kopplung bestaetigen 381204");
    expect(() => koppelBefehl("bestaetigen", "12345")).toThrow(EingabeFehler);
    expect(koppelBefehl("bestaetigen", "381204; reboot")).toBe("sudo -n cinevia-server kopplung bestaetigen 381204");
  });
});

describe("koppelnHelfen", () => {
  it("gibt Code und Geraet zurueck", async () => {
    const ssh = new SshAttrappe([[/kopplung/, { stdout: ZWEI }]]);
    const r = await koppelnHelfen(ssh, { host: "raspberrypi.local" }, "zeigen", undefined);
    expect(r).toMatch(/"Wohnzimmer" \(Fernseher, tvOS 26\.2\): Code 381 204, Kennung K7-XQ/);
    expect(r).toMatch(/https:\/\/raspberrypi\.local:8443\/web\/#\/kopplung/);
  });
  it("web-link", async () => {
    const ssh = new SshAttrappe([[/web-link/, { stdout: LINK }]]);
    const r = await koppelnHelfen(ssh, { host: "pi" }, "web-link", undefined, "en");
    expect(r).toMatch(/One-time link .*anmelden\/abc123XYZ/);
  });
  it("sudo mit Passwort: Befehl fuer das eigene Terminal", async () => {
    const ssh = new SshAttrappe([[/./, { code: 1, stderr: "sudo: a password is required" }]]);
    const r = await koppelnHelfen(ssh, { host: "pi", user: "pi" }, "zeigen", undefined);
    expect(r).toMatch(/ssh -t pi@pi 'sudo cinevia-server kopplung'/);
  });
  it("nicht installiert", async () => {
    const ssh = new SshAttrappe([[/./, { code: 1, stderr: "sudo: cinevia-server: command not found" }]]);
    expect(await koppelnHelfen(ssh, { host: "pi" }, "zeigen", undefined)).toMatch(/nicht installiert/);
  });
  it("kein Geraet wartet", async () => {
    const ssh = new SshAttrappe([[/./, { stdout: "Gerade wartet kein Geraet auf die Kopplung.\n" }]]);
    expect(await koppelnHelfen(ssh, { host: "pi" }, "zeigen", undefined)).toMatch(/aktion=warten/);
  });
});
