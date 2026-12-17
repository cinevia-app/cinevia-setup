import { type Ausfuehrer, type Ziel, erklaereFehler, pruefeZiel, sshZiel } from "../ssh.js";
import { type Sprache, rueckfrage, t } from "../sprache.js";
import { PORT } from "../konstanten.js";

/**
 * Nur lesend: ein Shell-Skript, das je Zeile schluessel=wert ausgibt. Laeuft ohne root.
 * Read-only: prints key=value lines, works without root.
 */
export const PRUEF_SKRIPT = [
  `echo "kernel=$(uname -s)"`,
  `echo "arch=$(uname -m)"`,
  `echo "os=$( (. /etc/os-release 2>/dev/null && printf '%s' "$PRETTY_NAME") )"`,
  `echo "os_id=$( (. /etc/os-release 2>/dev/null && printf '%s %s' "$ID" "$ID_LIKE") )"`,
  `echo "rechnername=$(hostname 2>/dev/null)"`,
  `echo "speicher_kb=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null)"`,
  `echo "frei_usr_local_mb=$(df -Pm /usr/local 2>/dev/null | awk 'NR==2 {print $4}')"`,
  `echo "frei_var_lib_mb=$(df -Pm /var/lib 2>/dev/null | awk 'NR==2 {print $4}')"`,
  `echo "systemd=$(systemctl --version 2>/dev/null | awk 'NR==1 {print $2}')"`,
  `echo "systemd_laeuft=$([ -d /run/systemd/system ] && echo ja || echo nein)"`,
  `echo "cinevia_programm=$(command -v cinevia-server 2>/dev/null)"`,
  `echo "filmhort_programm=$(command -v filmhort-server 2>/dev/null)"`,
  `echo "cinevia_dienst=$(systemctl is-active cinevia-server 2>/dev/null)"`,
  `echo "filmhort_dienst=$(systemctl is-active filmhort-server 2>/dev/null)"`,
  `echo "cinevia_daten=$([ -d /var/lib/cinevia ] && echo ja || echo nein)"`,
  `echo "filmhort_daten=$([ -d /var/lib/filmhort ] && echo ja || echo nein)"`,
  `echo "port_${PORT}=$( (ss -Hltn 2>/dev/null || netstat -ltn 2>/dev/null) | awk '{for(i=1;i<=NF;i++) if ($i ~ /:${PORT}$/) {print "belegt"; exit}}')"`,
  `echo "docker=$(command -v docker 2>/dev/null)"`,
  `echo "ffmpeg=$(command -v ffmpeg 2>/dev/null)"`,
  `echo "curl=$(command -v curl 2>/dev/null)"`,
  `echo "dpkg=$(command -v dpkg 2>/dev/null)"`,
  `echo "sudo_ohne_passwort=$(sudo -n true 2>/dev/null && echo ja || echo nein)"`,
  `echo "platten=$(df -P -x tmpfs -x devtmpfs -x squashfs -x overlay 2>/dev/null | awk 'NR>1 && $2>8000000 && $6!="/" && $6 !~ "^/(boot|run|sys|proc|dev|snap|var/lib/docker)" {printf "%s ", $6}')"`,
].join("; ");

export type Stand = "ok" | "hinweis" | "problem";
export interface Punkt { name: string; stand: Stand; text: string; }

export interface Befund {
  werte: Record<string, string>;
  punkte: Punkt[];
  geeignet: boolean;
  empfehlung: "skript" | "deb" | "docker" | "keine";
  vorhanden: "cinevia" | "filmhort" | "keine";
}

export function zerlege(ausgabe: string): Record<string, string> {
  const w: Record<string, string> = {};
  for (const zeile of ausgabe.split("\n")) {
    const i = zeile.indexOf("=");
    if (i > 0) w[zeile.slice(0, i).trim()] = zeile.slice(i + 1).trim();
  }
  return w;
}

export function bewerte(w: Record<string, string>, sprache: Sprache = "de"): Befund {
  const p: Punkt[] = [];
  const dazu = (name: string, stand: Stand, de: string, en: string) => p.push({ name, stand, text: t(sprache, de, en) });
  const linux = w.kernel === "Linux";
  dazu("system", linux ? "ok" : "problem", `${w.os || w.kernel || "?"}`, `${w.os || w.kernel || "?"}`);
  if (!linux) dazu("system", "problem", "Kein Linux: Cinevia als Dienst laeuft unter Linux; sonst Docker.", "Not Linux: Cinevia as a service runs on Linux; otherwise Docker.");
  const id = (w.os_id || "").split(/\s+/);
  if (linux && !id.some((x) => ["debian", "ubuntu", "raspbian"].includes(x))) {
    dazu("system", "hinweis", "Nicht Debian/Ubuntu/Raspberry Pi OS; geht meist trotzdem (systemd noetig).", "Not Debian/Ubuntu/Raspberry Pi OS; usually still works (needs systemd).");
  }
  const arch = w.arch || "";
  const arch64 = /^(aarch64|arm64|x86_64|amd64)$/.test(arch);
  if (arch64) dazu("architektur", "ok", `${arch} (64 Bit)`, `${arch} (64-bit)`);
  else if (/^armv[67]/.test(arch)) dazu("architektur", "problem", `${arch}: 32-Bit-System. Raspberry Pi OS 64-Bit neu aufspielen.`, `${arch}: 32-bit OS. Reinstall Raspberry Pi OS 64-bit.`);
  else dazu("architektur", "problem", `${arch || "?"} wird nicht unterstuetzt (nur arm64 und amd64).`, `${arch || "?"} is not supported (arm64 and amd64 only).`);

  const kb = Number(w.speicher_kb || 0);
  if (kb > 0) {
    const mb = Math.round(kb / 1024);
    dazu("speicher", mb < 900 ? "hinweis" : "ok", `${mb} MB Arbeitsspeicher${mb < 900 ? " (knapp; 1 GB oder mehr empfohlen)" : ""}`,
      `${mb} MB RAM${mb < 900 ? " (tight; 1 GB or more recommended)" : ""}`);
  }
  for (const [schluessel, ort] of [["frei_usr_local_mb", "/usr/local"], ["frei_var_lib_mb", "/var/lib"]] as const) {
    const frei = Number(w[schluessel]);
    if (w[schluessel] === undefined || w[schluessel] === "" || Number.isNaN(frei)) continue;
    dazu("platz", frei < 200 ? "problem" : "ok", `${ort}: ${frei} MB frei${frei < 200 ? " (mindestens 200 MB)" : ""}`,
      `${ort}: ${frei} MB free${frei < 200 ? " (at least 200 MB)" : ""}`);
  }
  const sd = Number(w.systemd || 0);
  const systemdLaeuft = w.systemd_laeuft === "ja";
  if (!systemdLaeuft) dazu("systemd", "hinweis", "systemd laeuft nicht: Installation als Dienst geht nicht, Docker schon.", "systemd is not running: no service install, Docker works.");
  else if (sd < 248) dazu("systemd", "hinweis", `systemd ${sd || "?"} ist alt (getestet ab 248).`, `systemd ${sd || "?"} is old (tested from 248).`);
  else dazu("systemd", "ok", `systemd ${sd}`, `systemd ${sd}`);

  let vorhanden: Befund["vorhanden"] = "keine";
  if (w.cinevia_programm || w.cinevia_daten === "ja" || w.cinevia_dienst === "active") {
    vorhanden = "cinevia";
    dazu("installation", "hinweis", `Cinevia ist schon da (Dienst: ${w.cinevia_dienst || "?"}). Neu installieren aktualisiert; sonst gleich status oder koppeln_helfen.`,
      `Cinevia is already installed (service: ${w.cinevia_dienst || "?"}). Installing again updates it; otherwise use status or koppeln_helfen.`);
  } else if (w.filmhort_programm || w.filmhort_daten === "ja" || w.filmhort_dienst === "active") {
    vorhanden = "filmhort";
    dazu("installation", "hinweis", "Alte Installation unter dem Namen Filmhort gefunden. install.sh oder das .deb ziehen sie einmalig um; Zugaenge und Kopplungen bleiben.",
      "Old installation named Filmhort found. install.sh or the .deb migrate it once; logins and pairings are kept.");
  } else {
    dazu("installation", "ok", "Noch kein Cinevia installiert.", "Cinevia is not installed yet.");
  }
  const port = w[`port_${PORT}`];
  if (port === "belegt") {
    const eigen = vorhanden !== "keine" && (w.cinevia_dienst === "active" || w.filmhort_dienst === "active");
    dazu("port", eigen ? "ok" : "hinweis", eigen ? `Port ${PORT} belegt (vom laufenden Server).` : `Port ${PORT} ist belegt; installieren mit anderem Port (--port).`,
      eigen ? `Port ${PORT} in use (by the running server).` : `Port ${PORT} is in use; install with another port (--port).`);
  } else {
    dazu("port", "ok", `Port ${PORT} frei.`, `Port ${PORT} free.`);
  }
  if (!w.curl) dazu("werkzeuge", "hinweis", "curl fehlt (sudo apt install curl).", "curl is missing (sudo apt install curl).");
  if (!w.ffmpeg) dazu("werkzeuge", "hinweis", "ffmpeg fehlt: ohne Umwandler (Ton fuer Fernseher, DVDs). Nachholen: sudo apt install ffmpeg.", "ffmpeg missing: no converter (TV audio, DVDs). Later: sudo apt install ffmpeg.");
  dazu("sudo", w.sudo_ohne_passwort === "ja" ? "ok" : "hinweis",
    w.sudo_ohne_passwort === "ja" ? "sudo ohne Passwort: dieser Assistent kann installieren." : "sudo braucht ein Passwort: den Installationsbefehl tippst du dann selbst im Terminal (das Werkzeug zeigt ihn).",
    w.sudo_ohne_passwort === "ja" ? "sudo without password: this assistant can install." : "sudo needs a password: you then run the install command yourself (the tool shows it).");
  if (w.platten) dazu("platten", "ok", `Eingehaengte Platten: ${w.platten}`, `Mounted disks: ${w.platten}`);

  const geeignet = !p.some((x) => x.stand === "problem");
  let empfehlung: Befund["empfehlung"] = "keine";
  if (geeignet && systemdLaeuft) empfehlung = "skript";
  else if (linux && arch64 && w.docker) empfehlung = "docker";
  if (!linux && w.docker) empfehlung = "docker";
  return { werte: w, punkte: p, geeignet: geeignet || empfehlung === "docker", empfehlung, vorhanden };
}

export async function rechnerPruefen(ssh: Ausfuehrer, ziel: Ziel, sprache: Sprache = "de"): Promise<{ text: string; befund?: Befund }> {
  const z = pruefeZiel(ziel);
  const a = await ssh.ausfuehren(z, PRUEF_SKRIPT, { zeitlimitMs: 30_000 });
  if (a.code !== 0 && !a.stdout.includes("kernel=")) {
    const grund = erklaereFehler(a, sprache === "en") ?? a.stderr.trim();
    return { text: t(sprache, `Keine Verbindung zu ${sshZiel(z)}: ${grund}`, `No connection to ${sshZiel(z)}: ${grund}`) + rueckfrage(sprache) };
  }
  const b = bewerte(zerlege(a.stdout), sprache);
  const zeichen = { ok: "ok  ", hinweis: "HINW", problem: "PROB" } as const;
  const zeilen = b.punkte.map((x) => `${zeichen[x.stand]}  ${x.name}: ${x.text}`);
  const empf = {
    skript: t(sprache, "Empfehlung: installieren mit art=skript (install.sh), zuerst als Trockenlauf.", "Recommendation: installieren with art=skript (install.sh), dry run first."),
    deb: "",
    docker: t(sprache, "Empfehlung: installieren mit art=docker (kein systemd).", "Recommendation: installieren with art=docker (no systemd)."),
    keine: t(sprache, "Dieser Rechner passt so nicht. Probleme oben beheben.", "This machine is not suitable as is. Fix the problems above."),
  }[b.empfehlung];
  const kopf = t(sprache, `Rechner ${sshZiel(z)} geprueft (nur gelesen, nichts geaendert):`, `Checked ${sshZiel(z)} (read only, nothing changed):`);
  return {
    text: `${kopf}\n\n${zeilen.join("\n")}\n\n${empf}` +
      rueckfrage(sprache, t(sprache, "Installationsart und Filmordner mit dem Nutzer klaeren", "agree on install method and film folder with the user")),
    befund: b,
  };
}
