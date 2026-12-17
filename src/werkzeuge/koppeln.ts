import { type Ausfuehrer, type Ziel, EingabeFehler, befehlFuerNutzer, erklaereFehler, kuerzen, nichtInstalliert, pruefeZiel, sshZiel, sudoBrauchtPasswort } from "../ssh.js";
import { type Sprache, rueckfrage, t } from "../sprache.js";
import { PORT } from "../konstanten.js";

export type KoppelAktion = "zeigen" | "warten" | "web-link" | "bestaetigen";

export interface Kopplung { geraet: string; code: string; kennung?: string; gueltig?: string; }

/** Liest die Ausgabe von `cinevia-server kopplung` (Kopplung+Befehl.swift im Server-Repo). */
export function zerlegeKopplungen(s: string): Kopplung[] {
  const l: Kopplung[] = [];
  let akt: Kopplung | undefined;
  for (const zeile of s.split("\n")) {
    const g = /^\s{2}(".*)$/.exec(zeile);
    if (g && !zeile.trimStart().startsWith("sudo")) { akt = { geraet: g[1].trim(), code: "" }; l.push(akt); continue; }
    const c = /^\s+Code:\s+([0-9]{3}) ?([0-9]{3})/.exec(zeile);
    if (c && akt) { akt.code = c[1] + c[2]; continue; }
    const k = /^\s+Kennung:\s+(\S+)/.exec(zeile);
    if (k && akt) { akt.kennung = k[1]; continue; }
    const v = /^\s+Gueltig:\s+(.*)$/.exec(zeile);
    if (v && akt) akt.gueltig = v[1].trim();
  }
  return l.filter((x) => x.code);
}

export function zerlegeLinks(s: string): string[] {
  return [...s.matchAll(/https?:\/\/\S+\/web\/#\/anmelden\/\S+/g)].map((m) => m[0]);
}

export function koppelBefehl(aktion: KoppelAktion, code?: string): string {
  switch (aktion) {
    case "zeigen": return "sudo -n cinevia-server kopplung";
    case "warten": return "sudo -n cinevia-server kopplung --warten";
    case "web-link": return "sudo -n cinevia-server web-link";
    case "bestaetigen": {
      const c = (code ?? "").replace(/\D/g, "");
      if (c.length !== 6) throw new EingabeFehler("Der Code hat sechs Ziffern, z. B. 381204 / the code has six digits");
      return `sudo -n cinevia-server kopplung bestaetigen ${c}`;
    }
  }
}

export async function koppelnHelfen(ssh: Ausfuehrer, ziel: Ziel, aktion: KoppelAktion = "zeigen", code: string | undefined, sprache: Sprache = "de"): Promise<string> {
  const z = pruefeZiel(ziel);
  const befehl = koppelBefehl(aktion, code);
  const browser = `https://${z.host}:${PORT}/web/#/kopplung`;
  const a = await ssh.ausfuehren(z, befehl, { zeitlimitMs: aktion === "warten" ? 330_000 : 30_000 });
  const teile = [t(sprache, `Auf ${sshZiel(z)} ausgefuehrt:`, `Ran on ${sshZiel(z)}:`), "```sh", befehl, "```"];
  if (sudoBrauchtPasswort(a)) {
    teile.push(t(sprache, "sudo braucht ein Passwort. Der Nutzer gibt selbst im Terminal ein:", "sudo needs a password. The user runs in their own terminal:"),
      "```sh", befehlFuerNutzer(z, befehl.replace("sudo -n ", "sudo ")), "```",
      t(sprache, `Oder ohne Terminal im Browser: ${browser}`, `Or without a terminal in the browser: ${browser}`));
    return teile.join("\n") + rueckfrage(sprache);
  }
  if (a.code !== 0 && nichtInstalliert(a)) {
    teile.push(t(sprache, "cinevia-server ist auf diesem Rechner nicht installiert (oder eine alte Filmhort-Fassung ohne 'kopplung'). Erst installieren.",
      "cinevia-server is not installed on this machine (or an old Filmhort version without 'kopplung'). Install first."));
    return teile.join("\n") + rueckfrage(sprache, "installieren");
  }
  const ausgabe = kuerzen([a.stdout, a.stderr].filter((s) => s.trim()).join("\n"), 40);
  teile.push("```", ausgabe || "(keine Ausgabe)", "```");
  if (a.code !== 0) {
    const grund = erklaereFehler(a, sprache === "en");
    if (grund) teile.push(grund);
  }
  if (aktion === "web-link") {
    const links = zerlegeLinks(a.stdout);
    if (links.length) {
      teile.push(t(sprache, `Einmal-Link (15 Minuten, einmal): ${links[0]}`, `One-time link (15 minutes, once): ${links[0]}`),
        t(sprache, "Der Link meldet den Browser mit allen Rechten an; nur selbst oeffnen, nicht weitergeben.", "The link signs the browser in with full rights; open it yourself, do not share it."));
    }
  } else {
    const k = zerlegeKopplungen(a.stdout);
    if (k.length) {
      teile.push(t(sprache, "Wartende Geraete:", "Waiting devices:"),
        ...k.map((x) => `- ${x.geraet}: Code ${x.code.slice(0, 3)} ${x.code.slice(3)}${x.kennung ? `, Kennung ${x.kennung}` : ""}${x.gueltig ? ` (${x.gueltig})` : ""}`),
        t(sprache, "Den Code am Geraet eingeben, oder (nach Rueckfrage) mit aktion=bestaetigen freigeben. Unbekanntes Geraet: nichts tun, verfaellt nach 5 Minuten.",
          "Enter the code on the device, or (after asking) approve with aktion=bestaetigen. Unknown device: do nothing, it expires after 5 minutes."));
    } else if (aktion !== "bestaetigen" && a.code === 0) {
      teile.push(t(sprache, "Gerade wartet kein Geraet. In der App den Server waehlen und \"Koppeln\" antippen, dann aktion=warten.",
        "No device waiting. In the app pick the server and tap \"Pair\", then aktion=warten."));
    }
  }
  teile.push(t(sprache, `Im Browser geht es auch: ${browser}`, `Also in the browser: ${browser}`));
  return teile.join("\n") + rueckfrage(sprache, aktion === "bestaetigen" ? undefined : t(sprache, "Freigabe eines Geraets nur, wenn der Nutzer es kennt", "approve a device only if the user knows it"));
}
