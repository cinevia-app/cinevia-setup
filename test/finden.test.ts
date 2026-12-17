import { describe, expect, it } from "vitest";
import { type Gefunden, type Suche, serverFinden } from "../src/werkzeuge/finden.js";

class SucheAttrappe implements Suche {
  typen: readonly string[] = [];
  constructor(private funde: Gefunden[]) {}
  async suchen(typen: readonly string[]) { this.typen = typen; return this.funde; }
}

const pi = (dienst: string, adressen: string[]): Gefunden => ({ name: "Cinevia auf raspberrypi", dienst, host: "raspberrypi.local", port: 8443, adressen, txt: { version: "1.0.0" } });

describe("serverFinden", () => {
  it("sucht nach neuem und altem Namen und fasst einen Server zusammen", async () => {
    const s = new SucheAttrappe([pi("_cinevia._tcp", ["192.168.1.20"]), pi("_filmhort._tcp", ["192.168.1.20", "fe80::1"])]);
    const r = await serverFinden(s, "de", 1);
    expect(s.typen).toEqual(["cinevia", "filmhort"]);
    expect(r.text).toMatch(/^1 Server gefunden/);
    expect(r.text).toMatch(/raspberrypi\.local:8443 \(192\.168\.1\.20, fe80::1\) \[_cinevia\._tcp, _filmhort\._tcp\]/);
    expect(r.text).toMatch(/https:\/\/raspberrypi\.local:8443\/web\//);
    expect(r.text).not.toMatch(/alte Fassung/);
  });
  it("nur Filmhort: Hinweis auf alte Fassung", async () => {
    const r = await serverFinden(new SucheAttrappe([pi("_filmhort._tcp", ["10.0.0.2"])]), "de", 1);
    expect(r.text).toMatch(/alte Fassung/);
  });
  it("nichts gefunden: Gruende nennen", async () => {
    const r = await serverFinden(new SucheAttrappe([]), "en", 1);
    expect(r.text).toMatch(/No Cinevia server found/);
    expect(r.text).toMatch(/network_mode: host/);
  });
  it("Fehler der Suche", async () => {
    const r = await serverFinden({ suchen: async () => { throw new Error("EADDRINUSE"); } }, "de", 1);
    expect(r.text).toMatch(/EADDRINUSE/);
  });
});
