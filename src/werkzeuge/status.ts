import { type Ausfuehrer, type Ziel, erklaereFehler, kuerzen, nichtInstalliert, pruefeZiel, sshZiel } from "../ssh.js";
import { type Sprache, rueckfrage, t } from "../sprache.js";
import { ISSUES } from "../konstanten.js";

/** Form von `cinevia-server diagnose --json` (Diagnose.swift im Server-Repo; Schluessel camelCase). */
export interface DiagnosePunkt { bereich: string; name: string; stand: "ok" | "hinweis" | "problem"; text: string; naechsterSchritt?: string; }
export interface DiagnoseErgebnis { version: string; system: string; zeit: string; probleme: number; hinweise: number; punkte: DiagnosePunkt[]; warnungen: string[]; }

// Mit sudo vollstaendig; ohne Passwort-sudo dieselbe Diagnose ohne root (meldet dann selbst, was fehlt).
export const STATUS_BEFEHL = "sudo -n cinevia-server diagnose --json 2>/dev/null || cinevia-server diagnose --json";

export function leseDiagnose(s: string): DiagnoseErgebnis | undefined {
  const start = s.indexOf("{");
  if (start < 0) return undefined;
  try {
    const j = JSON.parse(s.slice(start)) as Omit<Partial<DiagnoseErgebnis>, "punkte"> & { punkte?: Array<DiagnosePunkt & { naechster_schritt?: string }> };
    if (!Array.isArray(j.punkte)) return undefined;
    return {
      version: String(j.version ?? "?"), system: String(j.system ?? "?"), zeit: String(j.zeit ?? ""),
      probleme: Number(j.probleme ?? 0), hinweise: Number(j.hinweise ?? 0),
      punkte: j.punkte.map((p) => ({ ...p, naechsterSchritt: p.naechsterSchritt ?? p.naechster_schritt })),
      warnungen: Array.isArray(j.warnungen) ? j.warnungen.map(String) : [],
    };
  } catch {
    return undefined;
  }
}

export function fasseZusammen(d: DiagnoseErgebnis, sprache: Sprache = "de"): string {
  const reihe = [...d.punkte.filter((p) => p.stand === "problem"), ...d.punkte.filter((p) => p.stand === "hinweis"), ...d.punkte.filter((p) => p.stand === "ok")];
  const zeichen = { ok: "ok  ", hinweis: "HINW", problem: "PROB" } as const;
  const z = [
    `Cinevia ${d.version}, ${d.system}${d.zeit ? `, ${d.zeit}` : ""}`,
    d.probleme === 0 && d.hinweise === 0
      ? t(sprache, "Alles in Ordnung.", "All fine.")
      : t(sprache, `${d.probleme} Problem(e), ${d.hinweise} Hinweis(e).`, `${d.probleme} problem(s), ${d.hinweise} hint(s).`),
    "",
  ];
  for (const p of reihe) {
    z.push(`${zeichen[p.stand] ?? p.stand}  ${p.bereich}/${p.name}: ${p.text}`);
    if (p.naechsterSchritt && p.stand !== "ok") z.push(`      -> ${p.naechsterSchritt}`);
  }
  if (d.warnungen.length) z.push("", t(sprache, "Letzte Warnungen im Log:", "Recent log warnings:"), ...d.warnungen.slice(-5).map((w) => `  ${w}`));
  if (d.probleme > 0) z.push("", t(sprache, `Fehlerbericht fuer ${ISSUES}: am Server sudo cinevia-server diagnose --bericht (vor dem Absenden lesen).`,
    `Bug report for ${ISSUES}: on the server run sudo cinevia-server diagnose --bericht (read before posting).`));
  return z.join("\n");
}

export async function status(ssh: Ausfuehrer, ziel: Ziel, sprache: Sprache = "de"): Promise<{ text: string; diagnose?: DiagnoseErgebnis }> {
  const z = pruefeZiel(ziel);
  const a = await ssh.ausfuehren(z, STATUS_BEFEHL, { zeitlimitMs: 60_000 });
  const d = leseDiagnose(a.stdout);
  if (!d) {
    if (nichtInstalliert(a)) {
      return { text: t(sprache, `Auf ${sshZiel(z)} ist cinevia-server nicht installiert. Erst rechner_pruefen, dann installieren.`,
        `cinevia-server is not installed on ${sshZiel(z)}. Run rechner_pruefen, then installieren.`) + rueckfrage(sprache, "installieren") };
    }
    const grund = erklaereFehler(a, sprache === "en") ?? kuerzen(a.stderr || a.stdout, 15);
    return { text: t(sprache, `Keine Diagnose von ${sshZiel(z)}: ${grund}`, `No diagnosis from ${sshZiel(z)}: ${grund}`) + rueckfrage(sprache) };
  }
  return { text: `${t(sprache, `Diagnose von ${sshZiel(z)} (nur lesend):`, `Diagnosis of ${sshZiel(z)} (read only):`)}\n\n${fasseZusammen(d, sprache)}` +
    rueckfrage(sprache, t(sprache, "den ersten naechsten Schritt erst nach Zustimmung ausfuehren", "carry out the first next step only after approval")), diagnose: d };
}
