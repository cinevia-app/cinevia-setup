import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { type Ausfuehrer, EingabeFehler, SystemSsh } from "./ssh.js";
import { type Suche, BonjourSuche, serverFinden } from "./werkzeuge/finden.js";
import { erklaeren } from "./werkzeuge/erklaeren.js";
import { rechnerPruefen } from "./werkzeuge/rechner.js";
import { installieren } from "./werkzeuge/installieren.js";
import { koppelnHelfen } from "./werkzeuge/koppeln.js";
import { status } from "./werkzeuge/status.js";
import { naechsteSchritte } from "./werkzeuge/schritte.js";
import { zweisprachig } from "./sprache.js";
import { VERSION } from "./konstanten.js";

export interface Abhaengigkeiten {
  ssh?: Ausfuehrer;
  suche?: Suche;
}

const sprache = z.enum(["de", "en"]).optional().describe("Sprache der Antwort / answer language (de, en); Standard de");
const host = z.string().min(1).max(253).describe("Rechnername, Adresse oder Alias aus ~/.ssh/config / host, IP or ssh alias (z. B. raspberrypi.local)");
const user = z.string().max(32).optional().describe("SSH-Nutzer / SSH user (leer: aus ~/.ssh/config bzw. aktueller Nutzer)");

function text(s: string) {
  return { content: [{ type: "text" as const, text: s }] };
}

async function sicher(f: () => Promise<string>) {
  try {
    return text(await f());
  } catch (e) {
    if (e instanceof EingabeFehler) return { ...text(e.message), isError: true };
    return { ...text(`Fehler / error: ${e instanceof Error ? e.message : String(e)}`), isError: true };
  }
}

export function erzeugeServer(abh: Abhaengigkeiten = {}): McpServer {
  const ssh = abh.ssh ?? new SystemSsh();
  const suche = abh.suche ?? new BonjourSuche();
  const server = new McpServer(
    { name: "cinevia-setup", title: "Cinevia Setup", version: VERSION },
    {
      instructions: zweisprachig(
        "Hilft, Cinevia (Filmserver fuers Heimnetz) zu verstehen, zu installieren und einzurichten. Reihenfolge: erklaeren, rechner_pruefen, " +
          "installieren (erst Plan, dann Trockenlauf, dann echt - jeweils nur nach Zustimmung des Nutzers), server_finden, koppeln_helfen, status, naechste_schritte. " +
          "Nie Passwoerter erfragen; sudo-Passwoerter tippt der Nutzer im eigenen Terminal.",
        "Helps to understand, install and set up Cinevia (home network film server). Order: erklaeren, rechner_pruefen, installieren (plan, then dry run, " +
          "then for real - each only after the user's OK), server_finden, koppeln_helfen, status, naechste_schritte. Never ask for passwords; the user types sudo passwords in their own terminal."),
    },
  );

  server.registerTool("erklaeren", {
    title: "Cinevia erklaeren / Explain Cinevia",
    description: zweisprachig("Was Cinevia ist, was man braucht (Rechner im Heimnetz, Filme als Dateien, App) und wie der Ablauf ist.",
      "What Cinevia is, what you need (machine on the home network, films as files, app) and the steps."),
    inputSchema: { thema: z.enum(["ueberblick", "voraussetzungen", "ablauf", "datenschutz"]).optional().describe("Nur ein Thema / single topic"), sprache },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => sicher(async () => erklaeren(a.sprache, a.thema)));

  server.registerTool("rechner_pruefen", {
    title: "Rechner pruefen / Check machine",
    description: zweisprachig("Prueft per SSH (System-ssh, Schluessel des Nutzers, nur lesend) System, Architektur, Speicher, Platz, systemd, vorhandene Cinevia/Filmhort-Installation und Port 8443; empfiehlt den Installationsweg.",
      "Checks via SSH (system ssh, user's keys, read only) OS, architecture, memory, disk, systemd, existing Cinevia/Filmhort install and port 8443; recommends an install method."),
    inputSchema: { host, user, sprache },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => sicher(async () => (await rechnerPruefen(ssh, { host: a.host, user: a.user }, a.sprache)).text));

  server.registerTool("installieren", {
    title: "Cinevia installieren / Install Cinevia",
    description: zweisprachig(
      "Installiert Cinevia auf dem Rechner auf einem der offiziellen Wege (art: skript = install.sh, deb = Debian-Paket, docker = Docker Compose). " +
        "Ohne bestaetigt=true wird nur der Befehl gezeigt. trockenlauf=true (Standard) aendert nichts (install.sh --probe, apt --simulate, compose config). " +
        "Echte Installation nur mit trockenlauf=false und bestaetigt=true, nachdem der Nutzer den Befehl gesehen und zugestimmt hat.",
      "Installs Cinevia via an official method (art: skript = install.sh, deb = Debian package, docker = Docker Compose). Without bestaetigt=true it only shows the command. " +
        "trockenlauf=true (default) changes nothing. Real install only with trockenlauf=false and bestaetigt=true after the user saw and approved the command."),
    inputSchema: {
      host, user,
      filmordner: z.string().max(4096).optional().describe("Absoluter Ordner mit den Filmen auf dem Rechner / absolute film folder (z. B. /srv/filme); bei docker Pflicht"),
      art: z.enum(["skript", "deb", "docker"]).default("skript").describe("Installationsweg / install method"),
      trockenlauf: z.boolean().default(true).describe("Nur pruefen, nichts aendern / dry run"),
      bestaetigt: z.boolean().default(false).describe("Der Nutzer hat den gezeigten Befehl freigegeben / user approved the command shown"),
      port: z.number().int().min(1).max(65535).optional().describe("Anderer Port als 8443 (nur art=skript)"),
      sprache,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, async (a) => sicher(() => installieren(ssh, {
    ziel: { host: a.host, user: a.user }, art: a.art, filmordner: a.filmordner, trockenlauf: a.trockenlauf, bestaetigt: a.bestaetigt, port: a.port,
  }, a.sprache)));

  server.registerTool("server_finden", {
    title: "Server finden / Find servers",
    description: zweisprachig("Sucht Cinevia-Server im lokalen Netz per Bonjour/mDNS (_cinevia._tcp und _filmhort._tcp).",
      "Finds Cinevia servers on the local network via Bonjour/mDNS (_cinevia._tcp and _filmhort._tcp)."),
    inputSchema: { sekunden: z.number().int().min(1).max(20).default(4).describe("Suchdauer / browse time"), sprache },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => sicher(async () => (await serverFinden(suche, a.sprache, a.sekunden)).text));

  server.registerTool("koppeln_helfen", {
    title: "Geraet koppeln / Pair a device",
    description: zweisprachig(
      "Fuehrt am Server 'sudo cinevia-server kopplung' aus und gibt Geraet und sechsstelligen Code zurueck (aktion=zeigen, warten = bis 5 Minuten warten), " +
        "'web-link' fuer einen Einmal-Link in den Browser, oder 'kopplung bestaetigen <code>' (aktion=bestaetigen, nur nach Rueckfrage).",
      "Runs 'sudo cinevia-server kopplung' on the server and returns device and six-digit code (aktion=zeigen, warten = wait up to 5 minutes), " +
        "'web-link' for a one-time browser link, or approves a code (aktion=bestaetigen, only after asking the user)."),
    inputSchema: {
      host, user,
      aktion: z.enum(["zeigen", "warten", "web-link", "bestaetigen"]).default("zeigen"),
      code: z.string().max(12).optional().describe("Sechsstelliger Code fuer aktion=bestaetigen"),
      sprache,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  }, async (a) => sicher(() => koppelnHelfen(ssh, { host: a.host, user: a.user }, a.aktion, a.code, a.sprache)));

  server.registerTool("status", {
    title: "Status / Diagnose",
    description: zweisprachig("Wertet 'cinevia-server diagnose --json' am Server aus: Probleme zuerst, je mit naechstem Schritt. Nur lesend, ohne Geheimnisse.",
      "Evaluates 'cinevia-server diagnose --json' on the server: problems first, each with a next step. Read only, no secrets."),
    inputSchema: { host, user, sprache },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => sicher(async () => (await status(ssh, { host: a.host, user: a.user }, a.sprache)).text));

  server.registerTool("naechste_schritte", {
    title: "Naechste Schritte / Next steps",
    description: zweisprachig("Nach der Installation: App laden, Ordner pruefen, Server-MCP einbinden (Konfig-Schnipsel fuer Claude, Codex u. a.).",
      "After installing: get the app, check folders, connect the server MCP (config snippets for Claude, Codex and others)."),
    inputSchema: { host: z.string().max(253).optional().describe("Rechnername fuer die Schnipsel / host for the snippets"), sprache },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => sicher(async () => naechsteSchritte(a.sprache, a.host)));

  return server;
}
