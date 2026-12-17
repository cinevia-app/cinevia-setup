import { describe, expect, it } from "vitest";
import { Bonjour } from "bonjour-service";
import { BonjourSuche } from "../src/werkzeuge/finden.js";

// Echtes Multicast im lokalen Netz; in CI oft blockiert, deshalb nur mit CINEVIA_MDNS_TEST=1.
describe.runIf(process.env.CINEVIA_MDNS_TEST === "1")("BonjourSuche (echtes mDNS)", () => {
  it("findet einen selbst angekuendigten _cinevia._tcp-Dienst", async () => {
    const b = new Bonjour();
    b.publish({ name: "cinevia-setup-test", type: "cinevia", port: 18443, txt: { version: "test" } });
    try {
      const funde = await new BonjourSuche().suchen(["cinevia", "filmhort"], 2500);
      const f = funde.find((x) => x.name === "cinevia-setup-test");
      expect(f?.port).toBe(18443);
      expect(f?.dienst).toBe("_cinevia._tcp");
      expect(f?.txt.version).toBe("test");
    } finally {
      await new Promise<void>((r) => b.unpublishAll(() => b.destroy(() => r())));
    }
  });
});
