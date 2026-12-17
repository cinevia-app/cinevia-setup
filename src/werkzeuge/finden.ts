import { type Sprache, rueckfrage, t } from "../sprache.js";
import { BONJOUR } from "../konstanten.js";

export interface Gefunden {
  name: string;
  dienst: string;
  host: string;
  port: number;
  adressen: string[];
  txt: Record<string, string>;
}

/** Sucht Bonjour-Dienste; in Tests ersetzt. / Browses Bonjour services; replaced in tests. */
export interface Suche {
  suchen(typen: readonly string[], dauerMs: number): Promise<Gefunden[]>;
}

/** mDNS ueber bonjour-service (reines JavaScript, geht auf macOS, Linux und Windows). */
export class BonjourSuche implements Suche {
  async suchen(typen: readonly string[], dauerMs: number): Promise<Gefunden[]> {
    const { Bonjour } = await import("bonjour-service");
    const b = new Bonjour();
    const funde = new Map<string, Gefunden>();
    const browser = typen.map((typ) =>
      b.find({ type: typ, protocol: "tcp" }, (s) => {
        const txt: Record<string, string> = {};
        for (const [k, v] of Object.entries((s.txt ?? {}) as Record<string, unknown>)) txt[k] = Buffer.isBuffer(v) ? v.toString("utf8") : String(v);
        funde.set(`${typ}|${s.name}|${s.host}|${s.port}`, {
          name: s.name, dienst: `_${typ}._tcp`, host: s.host, port: s.port, adressen: s.addresses ?? [], txt,
        });
      }));
    await new Promise((r) => setTimeout(r, dauerMs));
    for (const x of browser) x.stop();
    await new Promise<void>((r) => b.destroy(() => r()));
    return [...funde.values()];
  }
}

export async function serverFinden(suche: Suche, sprache: Sprache = "de", sekunden = 4): Promise<{ text: string; funde: Gefunden[] }> {
  const dauer = Math.min(Math.max(sekunden, 1), 20) * 1000;
  let funde: Gefunden[];
  try {
    funde = await suche.suchen(BONJOUR, dauer);
  } catch (e) {
    return { text: t(sprache, `Bonjour-Suche ging nicht: ${String(e)}`, `Bonjour browse failed: ${String(e)}`) + rueckfrage(sprache), funde: [] };
  }
  // Ein Server meldet sich unter dem neuen und dem alten Namen: nach Rechner und Port zusammenfassen.
  const je = new Map<string, Gefunden & { dienste: string[] }>();
  for (const f of funde) {
    const k = `${f.host}|${f.port}`;
    const da = je.get(k);
    if (da) { if (!da.dienste.includes(f.dienst)) da.dienste.push(f.dienst); for (const a of f.adressen) if (!da.adressen.includes(a)) da.adressen.push(a); }
    else je.set(k, { ...f, adressen: [...f.adressen], dienste: [f.dienst] });
  }
  const liste = [...je.values()];
  if (liste.length === 0) {
    return {
      funde,
      text: t(sprache,
        `Kein Cinevia-Server im lokalen Netz gefunden (${dauer / 1000} s gesucht nach _cinevia._tcp und _filmhort._tcp).\n` +
        "Moegliche Gruende: Server laeuft nicht (status pruefen), anderes Netz/WLAN, Docker ohne network_mode: host, Firewall blockt mDNS (UDP 5353). " +
        "Die Adresse geht immer direkt: https://<rechner>:8443/web/",
        `No Cinevia server found on the local network (searched ${dauer / 1000} s for _cinevia._tcp and _filmhort._tcp).\n` +
        "Possible reasons: server not running (check status), different network/Wi-Fi, Docker without network_mode: host, firewall blocks mDNS (UDP 5353). " +
        "The address always works directly: https://<host>:8443/web/") + rueckfrage(sprache),
    };
  }
  const zeilen = liste.map((f) => {
    const adr = f.adressen.filter((a) => !a.includes(":")).concat(f.adressen.filter((a) => a.includes(":")));
    const txt = Object.entries(f.txt).map(([k, v]) => `${k}=${v}`).join(", ");
    return `- ${f.name}: ${f.host}:${f.port} (${adr.join(", ") || "?"}) [${f.dienste.join(", ")}]${txt ? ` {${txt}}` : ""}\n  https://${f.host.replace(/\.$/, "")}:${f.port}/web/`;
  });
  const alt = liste.some((f) => f.dienste.length === 1 && f.dienste[0] === "_filmhort._tcp");
  return {
    funde,
    text: t(sprache, `${liste.length} Server gefunden:`, `${liste.length} server(s) found:`) + `\n${zeilen.join("\n")}` +
      (alt ? "\n\n" + t(sprache, "Ein Server meldet sich nur als Filmhort: alte Fassung, Aktualisieren mit installieren (Umzug einmalig von Hand).", "A server only announces itself as Filmhort: old version, update with installieren (one-time manual migration).") : "") +
      rueckfrage(sprache, t(sprache, "etwa status oder koppeln_helfen fuer diesen Rechner", "e.g. status or koppeln_helfen for this host")),
  };
}
