import { describe, expect, it } from "vitest";
import { Bonjour } from "bonjour-service";
import { BonjourBrowser, SERVICE_TYPES } from "../src/tools/find-servers.js";

// Real multicast on the local network; often blocked in CI, so only with CINEVIA_MDNS_TEST=1.
describe.runIf(process.env.CINEVIA_MDNS_TEST === "1")("BonjourBrowser (real mDNS)", () => {
  it("finds a _cinevia._tcp service it announced itself", async () => {
    const b = new Bonjour();
    b.publish({ name: "cinevia-setup-test", type: "cinevia", port: 18443, txt: { version: "test" } });
    try {
      const found = await new BonjourBrowser().browse(SERVICE_TYPES, 2500);
      const f = found.find((x) => x.name === "cinevia-setup-test");
      expect(f?.port).toBe(18443);
      expect(f?.service).toBe("_cinevia._tcp");
      expect(f?.txt.version).toBe("test");
    } finally {
      await new Promise<void>((r) => b.unpublishAll(() => b.destroy(() => r())));
    }
  });
});
