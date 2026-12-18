import { describe, expect, it } from "vitest";
import { type Browser, type Found, findServers } from "../src/tools/find-servers.js";
import { LEGACY_BONJOUR_SERVICES } from "../src/legacy-v1/index.js";

class FakeBrowser implements Browser {
  types: readonly string[] = [];
  constructor(private found: Found[]) {}
  async browse(types: readonly string[]) { this.types = types; return this.found; }
}

const LEGACY = `_${LEGACY_BONJOUR_SERVICES[0]}._tcp`;
const pi = (service: string, addresses: string[]): Found => ({ name: "Cinevia on raspberrypi", service, host: "raspberrypi.local", port: 8443, addresses, txt: { version: "1.0.0" } });

describe("findServers", () => {
  it("browses the current and the former service type and merges one server", async () => {
    const b = new FakeBrowser([pi("_cinevia._tcp", ["192.168.1.20"]), pi(LEGACY, ["192.168.1.20", "fe80::1"])]);
    const r = await findServers(b, "en", 1);
    expect(b.types).toEqual(["cinevia", ...LEGACY_BONJOUR_SERVICES]);
    expect(r.text).toMatch(/^1 server\(s\) found/);
    expect(r.text).toContain(`raspberrypi.local:8443 (192.168.1.20, fe80::1) [_cinevia._tcp, ${LEGACY}]`);
    expect(r.text).toMatch(/https:\/\/raspberrypi\.local:8443\/web\//);
    expect(r.text).not.toMatch(/old version/);
  });
  it("only the former service type: hint about the old version", async () => {
    const r = await findServers(new FakeBrowser([pi(LEGACY, ["10.0.0.2"])]), "en", 1);
    expect(r.text).toMatch(/old version/);
  });
  it("nothing found: names reasons", async () => {
    const r = await findServers(new FakeBrowser([]), "en", 1);
    expect(r.text).toMatch(/No Cinevia server found/);
    expect(r.text).toMatch(/network_mode: host/);
  });
  it("browse error", async () => {
    const r = await findServers({ browse: async () => { throw new Error("EADDRINUSE"); } }, "en", 1);
    expect(r.text).toMatch(/EADDRINUSE/);
  });
});
