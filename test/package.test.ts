import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { VERSION } from "../src/constants.js";

const json = (f: string) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));

describe("package", () => {
  it("version and name match in package.json, server.json and the code", () => {
    const p = json("package.json"), s = json("server.json");
    expect(p.version).toBe(VERSION);
    expect(s.version).toBe(VERSION);
    expect(s.packages[0].version).toBeUndefined();   // OCI: version only in the image tag
    expect(s.packages[0].registryType).toBe("oci");
    expect(s.packages[0].identifier).toBe(`ghcr.io/cinevia-app/cinevia-setup:${VERSION}`);
    expect(s.name).toBe(p.mcpName);
    expect(s.description.length).toBeLessThanOrEqual(100);
    expect(p.license).toBe("Apache-2.0");
  });
});
