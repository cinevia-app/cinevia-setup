import { spawn } from "node:child_process";

/** Ergebnis eines Befehls auf dem Zielrechner. */
export interface Ausgabe {
  code: number;
  stdout: string;
  stderr: string;
}

export interface Ziel {
  host: string;
  user?: string;
}

/**
 * Fuehrt einen Befehl auf dem Zielrechner aus. In Tests ersetzt durch eine Attrappe.
 * Runs a command on the target machine; replaced by a fake in tests.
 */
export interface Ausfuehrer {
  ausfuehren(ziel: Ziel, befehl: string, optionen?: { zeitlimitMs?: number }): Promise<Ausgabe>;
}

// Rechnername, IPv4/IPv6 oder Alias aus ~/.ssh/config; nie mit "-" am Anfang (sonst Option fuer ssh).
const HOST = /^[A-Za-z0-9_:][A-Za-z0-9_.:%-]{0,252}$/;
const USER = /^[a-z_][a-z0-9_.-]{0,31}\$?$/i;

export class EingabeFehler extends Error {}

export function pruefeZiel(ziel: Ziel): Ziel {
  if (!HOST.test(ziel.host)) throw new EingabeFehler(`Ungueltiger Rechnername / invalid host: ${JSON.stringify(ziel.host)}`);
  if (ziel.user !== undefined && ziel.user !== "" && !USER.test(ziel.user)) {
    throw new EingabeFehler(`Ungueltiger Nutzername / invalid user: ${JSON.stringify(ziel.user)}`);
  }
  return { host: ziel.host, user: ziel.user || undefined };
}

/** Fuer die POSIX-Shell auf dem Zielrechner in einfache Anfuehrungszeichen setzen. */
export function sq(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function sshZiel(ziel: Ziel): string {
  return ziel.user ? `${ziel.user}@${ziel.host}` : ziel.host;
}

/** Wie der Nutzer denselben Befehl selbst ausfuehrt (mit -t, damit sudo nach dem Passwort fragen kann). */
export function befehlFuerNutzer(ziel: Ziel, befehl: string): string {
  return `ssh -t ${sshZiel(ziel)} ${sq(befehl)}`;
}

/**
 * System-ssh mit den Schluesseln und der ~/.ssh/config des Nutzers. BatchMode: ssh fragt nie nach einem Passwort;
 * fehlt ein Schluessel, kommt ein Fehler zurueck statt einer haengenden Abfrage.
 */
export class SystemSsh implements Ausfuehrer {
  constructor(private readonly programm = process.env.CINEVIA_SETUP_SSH || "ssh") {}

  ausfuehren(ziel: Ziel, befehl: string, optionen: { zeitlimitMs?: number } = {}): Promise<Ausgabe> {
    const z = pruefeZiel(ziel);
    const argumente = [
      "-o", "BatchMode=yes",
      "-o", "ConnectTimeout=10",
      "-o", "StrictHostKeyChecking=accept-new",
      "-T", "--", sshZiel(z), befehl,
    ];
    const zeitlimit = optionen.zeitlimitMs ?? 60_000;
    return new Promise((fertig) => {
      const p = spawn(this.programm, argumente, { stdio: ["ignore", "pipe", "pipe"] });
      let stdout = "", stderr = "";
      const grenze = 4 << 20;
      p.stdout.on("data", (d: Buffer) => { if (stdout.length < grenze) stdout += d.toString("utf8"); });
      p.stderr.on("data", (d: Buffer) => { if (stderr.length < grenze) stderr += d.toString("utf8"); });
      const uhr = setTimeout(() => { stderr += `\n[Zeitlimit ${Math.round(zeitlimit / 1000)} s ueberschritten]`; p.kill("SIGTERM"); }, zeitlimit);
      p.on("error", (e) => { clearTimeout(uhr); fertig({ code: 127, stdout, stderr: stderr + String(e) }); });
      p.on("close", (code) => { clearTimeout(uhr); fertig({ code: code ?? 255, stdout, stderr }); });
    });
  }
}

/** Typische ssh-/sudo-Fehler in einen Satz fuer Laien uebersetzen. */
export function erklaereFehler(a: Ausgabe, en = false): string | undefined {
  const e = a.stderr;
  const tr = (de: string, eng: string) => (en ? eng : de);
  if (/Permission denied \(publickey|Permission denied, please try again|Too many authentication failures/i.test(e)) {
    return tr("SSH-Anmeldung abgelehnt: kein passender Schluessel. Einmalig im Terminal: ssh-copy-id <nutzer>@<rechner> (Passwort tippt der Nutzer dort selbst).",
      "SSH login refused: no matching key. Once in a terminal: ssh-copy-id <user>@<host> (the user types the password there).");
  }
  if (/Could not resolve hostname|Name or service not known|nodename nor servname/i.test(e)) {
    return tr("Rechnername nicht gefunden. Zahlenadresse versuchen (am Rechner: hostname -I) oder <name>.local.",
      "Host name not found. Try the IP address (on the machine: hostname -I) or <name>.local.");
  }
  if (/Connection refused/i.test(e)) {
    return tr("SSH ist am Rechner nicht eingeschaltet. Raspberry Pi: sudo raspi-config, Interface Options, SSH; sonst: sudo apt install openssh-server.",
      "SSH is not enabled on the machine. Raspberry Pi: sudo raspi-config, Interface Options, SSH; otherwise: sudo apt install openssh-server.");
  }
  if (/timed out|Operation timed out|No route to host|Zeitlimit/i.test(e)) {
    return tr("Rechner antwortet nicht. Eingeschaltet und im selben Netz?", "Machine does not answer. Powered on and on the same network?");
  }
  if (/Host key verification failed|REMOTE HOST IDENTIFICATION HAS CHANGED/i.test(e)) {
    return tr("Der Schluessel des Rechners hat sich geaendert (neu aufgesetzt?). Pruefen und dann: ssh-keygen -R <rechner>.",
      "The machine's host key changed (reinstalled?). Check, then: ssh-keygen -R <host>.");
  }
  if (/sudo: (a password is required|a terminal is required|no tty present)/i.test(e)) {
    return tr("sudo braucht hier ein Passwort. Das tippt der Nutzer selbst: den unten gezeigten Befehl im eigenen Terminal ausfuehren.",
      "sudo needs a password here. The user types it: run the command shown below in their own terminal.");
  }
  if (/curl: \(22\).*\b404\b/.test(e)) {
    return tr("Download nicht gefunden (404): Cinevia ist unter dieser Adresse noch nicht veroeffentlicht, oder sie hat sich geaendert. Eine andere Quelle setzt die Umgebungsvariable CINEVIA_SETUP_URL.",
      "Download not found (404): Cinevia is not published at this address yet, or it changed. Set the environment variable CINEVIA_SETUP_URL for another source.");
  }
  if (a.code === 127 && /ENOENT/.test(e)) {
    return tr("ssh ist auf diesem Rechner nicht installiert (Windows: OpenSSH-Client unter Optionale Features).",
      "ssh is not installed on this computer (Windows: OpenSSH client under Optional features).");
  }
  return undefined;
}

/** Ob cinevia-server auf dem Rechner fehlt (englische und deutsche Meldungen von bash und sudo). */
export function nichtInstalliert(a: Ausgabe): boolean {
  return /cinevia-server: (command not found|Befehl nicht gefunden|not found|No such file)/i.test(a.stderr + "\n" + a.stdout);
}

/** Ob sudo am Passwort gescheitert ist (dann zeigt das Werkzeug den Befehl zum Selbst-Ausfuehren). */
export function sudoBrauchtPasswort(a: Ausgabe): boolean {
  return /sudo: (a password is required|a terminal is required|no tty present)/i.test(a.stderr);
}

/** Lange Ausgaben auf die letzten Zeilen kuerzen. */
export function kuerzen(s: string, zeilen = 60): string {
  const z = s.replace(/\s+$/, "").split("\n");
  return z.length <= zeilen ? z.join("\n") : [`[... ${z.length - zeilen} Zeilen gekuerzt]`, ...z.slice(-zeilen)].join("\n");
}
