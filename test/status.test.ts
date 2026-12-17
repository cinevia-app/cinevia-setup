import { describe, expect, it } from "vitest";
import { STATUS_BEFEHL, fasseZusammen, leseDiagnose, status } from "../src/werkzeuge/status.js";
import { SshAttrappe } from "./attrappe.js";

// Form wie Diagnose.Ergebnis im Server-Repo (JSONEncoder, sortierte Schluessel, camelCase)
const DIAGNOSE = JSON.stringify({
  hinweise: 1, probleme: 1, system: "Debian GNU/Linux 12, aarch64", version: "1.0.0", warnungen: ["2026-12-17T10:00:00Z warning Quelle /srv/filme nicht lesbar"],
  zeit: "2026-12-17T10:01:00Z",
  punkte: [
    { bereich: "system", name: "system", stand: "ok", text: "Debian 12" },
    { bereich: "ordner", name: "quelle_1", stand: "problem", text: "/srv/filme nicht lesbar", naechsterSchritt: "Rechte geben (docs/betrieb.md, Platten)" },
    { bereich: "dienst", name: "kopplung", stand: "hinweis", text: "ein Geraet wartet auf die Kopplung: Wohnzimmer", naechsterSchritt: "sudo cinevia-server kopplung" },
  ],
});

describe("leseDiagnose", () => {
  it("liest das JSON, auch mit Text davor", () => {
    const d = leseDiagnose("Warnung: xyz\n" + DIAGNOSE);
    expect(d?.version).toBe("1.0.0");
    expect(d?.punkte).toHaveLength(3);
  });
  it("snake_case wird auch verstanden", () => {
    const d = leseDiagnose(JSON.stringify({ punkte: [{ bereich: "a", name: "b", stand: "problem", text: "t", naechster_schritt: "s" }] }));
    expect(d?.punkte[0].naechsterSchritt).toBe("s");
  });
  it("kein JSON", () => {
    expect(leseDiagnose("bash: cinevia-server: command not found")).toBeUndefined();
    expect(leseDiagnose("{kaputt")).toBeUndefined();
  });
});

describe("fasseZusammen", () => {
  it("Probleme zuerst, dann Hinweise, mit naechstem Schritt", () => {
    const z = fasseZusammen(leseDiagnose(DIAGNOSE)!).split("\n");
    const prob = z.findIndex((l) => l.startsWith("PROB"));
    const hinw = z.findIndex((l) => l.startsWith("HINW"));
    const ok = z.findIndex((l) => l.startsWith("ok"));
    expect(prob).toBeGreaterThan(0);
    expect(prob).toBeLessThan(hinw);
    expect(hinw).toBeLessThan(ok);
    expect(z[prob + 1]).toMatch(/-> Rechte geben/);
    expect(z.join("\n")).toMatch(/diagnose --bericht/);
  });
});

describe("status", () => {
  it("ruft diagnose --json und fasst zusammen", async () => {
    const ssh = new SshAttrappe([[/diagnose --json/, { stdout: DIAGNOSE }]]);
    const r = await status(ssh, { host: "pi" });
    expect(ssh.aufrufe[0].befehl).toBe(STATUS_BEFEHL);
    expect(r.diagnose?.probleme).toBe(1);
    expect(r.text).toMatch(/1 Problem\(e\), 1 Hinweis\(e\)/);
  });
  it("nicht installiert", async () => {
    const ssh = new SshAttrappe([[/./, { code: 127, stderr: "bash: line 1: cinevia-server: command not found" }]]);
    expect((await status(ssh, { host: "pi" })).text).toMatch(/nicht installiert/);
  });
});

describe("status, deutsche Meldungen", () => {
  it("'Befehl nicht gefunden' heisst nicht installiert", async () => {
    const ssh = new SshAttrappe([[/./, { code: 127, stderr: "bash: Zeile 1: cinevia-server: Befehl nicht gefunden" }]]);
    expect((await status(ssh, { host: "cinevia-pi" })).text).toMatch(/nicht installiert/);
  });
});
