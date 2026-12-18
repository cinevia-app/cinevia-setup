import { describe, expect, it } from "vitest";
import { en } from "../src/locales/en.js";
import { de } from "../src/locales/de.js";
import { tr } from "../src/i18n.js";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("translations", () => {
  it("German has every key with the same placeholders", () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en) as Array<keyof typeof en>) {
      expect(de[k].trim(), k).not.toBe("");
      expect(placeholders(de[k]), k).toEqual(placeholders(en[k]));
    }
  });
  it("fills placeholders, English is the default", () => {
    expect(tr(undefined, "find.found", { count: 2 })).toBe("2 server(s) found:");
    expect(tr("de", "find.found", { count: 2 })).toBe(de["find.found"].replace("{count}", "2"));
  });
});
