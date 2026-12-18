import { type Language, confirmFirst, tr } from "../i18n.js";
import { BONJOUR_SERVICE, PORT } from "../constants.js";
import { LEGACY_BONJOUR_SERVICES, LEGACY_PRODUCT_NAME } from "../legacy-v1/index.js";

export interface Found {
  name: string;
  service: string;
  host: string;
  port: number;
  addresses: string[];
  txt: Record<string, string>;
}

/** Browses Bonjour services; replaced in tests. */
export interface Browser {
  browse(types: readonly string[], durationMs: number): Promise<Found[]>;
}

/** Bonjour types to browse: the current one and the one old servers announce. */
export const SERVICE_TYPES = [BONJOUR_SERVICE, ...LEGACY_BONJOUR_SERVICES] as const;
const LEGACY_SERVICES = LEGACY_BONJOUR_SERVICES.map((s) => `_${s}._tcp`);

/** mDNS via bonjour-service (plain JavaScript, works on macOS, Linux and Windows). */
export class BonjourBrowser implements Browser {
  async browse(types: readonly string[], durationMs: number): Promise<Found[]> {
    const { Bonjour } = await import("bonjour-service");
    const b = new Bonjour();
    const found = new Map<string, Found>();
    const browsers = types.map((type) =>
      b.find({ type, protocol: "tcp" }, (s) => {
        const txt: Record<string, string> = {};
        for (const [k, v] of Object.entries((s.txt ?? {}) as Record<string, unknown>)) txt[k] = Buffer.isBuffer(v) ? v.toString("utf8") : String(v);
        found.set(`${type}|${s.name}|${s.host}|${s.port}`, {
          name: s.name, service: `_${type}._tcp`, host: s.host, port: s.port, addresses: s.addresses ?? [], txt,
        });
      }));
    await new Promise((r) => setTimeout(r, durationMs));
    for (const x of browsers) x.stop();
    await new Promise<void>((r) => b.destroy(() => r()));
    return [...found.values()];
  }
}

export async function findServers(browser: Browser, lang: Language = "en", seconds = 4): Promise<{ text: string; found: Found[] }> {
  const duration = Math.min(Math.max(seconds, 1), 20) * 1000;
  const services = SERVICE_TYPES.map((s) => `_${s}._tcp`).join(", ");
  let found: Found[];
  try {
    found = await browser.browse(SERVICE_TYPES, duration);
  } catch (e) {
    return { text: tr(lang, "find.failed", { error: String(e) }) + confirmFirst(lang), found: [] };
  }
  // One server announces itself under the current and the former name: merge by host and port.
  const byHost = new Map<string, Found & { services: string[] }>();
  for (const f of found) {
    const k = `${f.host}|${f.port}`;
    const seen = byHost.get(k);
    if (seen) {
      if (!seen.services.includes(f.service)) seen.services.push(f.service);
      for (const a of f.addresses) if (!seen.addresses.includes(a)) seen.addresses.push(a);
    } else {
      byHost.set(k, { ...f, addresses: [...f.addresses], services: [f.service] });
    }
  }
  const list = [...byHost.values()];
  if (list.length === 0) {
    return { found, text: tr(lang, "find.none", { seconds: duration / 1000, services, port: PORT }) + confirmFirst(lang) };
  }
  const lines = list.map((f) => {
    const addr = f.addresses.filter((a) => !a.includes(":")).concat(f.addresses.filter((a) => a.includes(":")));
    const txt = Object.entries(f.txt).map(([k, v]) => `${k}=${v}`).join(", ");
    return `- ${f.name}: ${f.host}:${f.port} (${addr.join(", ") || "?"}) [${f.services.join(", ")}]${txt ? ` {${txt}}` : ""}\n  https://${f.host.replace(/\.$/, "")}:${f.port}/web/`;
  });
  const legacyOnly = list.some((f) => f.services.every((s) => LEGACY_SERVICES.includes(s)));
  return {
    found,
    text: tr(lang, "find.found", { count: list.length }) + `\n${lines.join("\n")}` +
      (legacyOnly ? "\n\n" + tr(lang, "find.legacyOnly", { legacyName: LEGACY_PRODUCT_NAME }) : "") +
      confirmFirst(lang, tr(lang, "find.next")),
  };
}
