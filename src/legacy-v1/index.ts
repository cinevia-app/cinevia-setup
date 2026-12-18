/**
 * LegacyV1: everything this tool needs to keep working with Cinevia server 1.0.x (German command line, API v1,
 * German JSON fields) and with assistants that still call the German tool names of cinevia-setup 1.0.
 *
 * This is the only place in the code base with German strings. Each one is wire format, not prose.
 * wire-compat for server 1.0 / app build 18, remove after 2.0.0.
 */
import type { ServerNames } from "../server-cli.js";

// wire-compat for server 1.0 / app build 18, remove after 2.0.0: the product's former name.
export const LEGACY_PRODUCT_NAME = "Filmhort";

// wire-compat for server 1.0 / app build 18, remove after 2.0.0: Bonjour type announced by old servers.
export const LEGACY_BONJOUR_SERVICES = ["filmhort"] as const;

// wire-compat for server 1.0 / app build 18, remove after 2.0.0: command line, install.sh, compose, API v1.
export const LEGACY_V1: ServerNames = {
  pairing: "kopplung",
  pairingWait: "--warten",
  pairingConfirm: "bestaetigen",
  webLink: "web-link",
  diagnoseJson: "diagnose --json",
  diagnoseReport: "diagnose --bericht",
  tokenCreate: "token anlegen --daten /var/lib/cinevia --name KI --rechte lesen,verwalten",
  install: { nonInteractive: "--ohne-fragen", pairingWait: "--kopplung", source: "--quelle", url: "--url", dryRun: "--probe", port: "--port" },
  compose: { file: "compose.beispiel.yml", filmsVariable: "FILME" },
  api: { base: "/api/v1", health: "/gesundheit" },
  web: { pairing: "kopplung" },
};

/**
 * Read-only check lines for an installation under the former name (key=value, like the main check script).
 * wire-compat for server 1.0 / app build 18, remove after 2.0.0.
 */
export const LEGACY_CHECK_LINES = [
  `echo "legacy_binary=$(command -v filmhort-server 2>/dev/null)"`,
  `echo "legacy_service=$(systemctl is-active filmhort-server 2>/dev/null)"`,
  `echo "legacy_data=$([ -d /var/lib/filmhort ] && echo yes || echo no)"`,
];

/** "command not found" as printed by bash under a German system locale (not our wire format, the OS's). */
export const LOCALIZED_NOT_FOUND = ["Befehl nicht gefunden"];

/** Line labels in the output of `cinevia-server kopplung` (server 1.0). wire-compat, remove after 2.0.0. */
export const LEGACY_PAIRING_LABELS = { deviceId: ["Kennung"], validity: ["Gueltig"] };

// Values of `gruende` in API v1 and their v2 names (protocol/legacy-v1-map.tsv of the server). remove after 2.0.0.
const LEGACY_HEALTH_REASONS: Record<string, string> = {
  platz_knapp: "space_low",
  sicherung_platz_knapp: "backup_space_low",
  neustart_nach_absturz: "restart_after_crash",
  umwandler_ohne_werkzeug: "converter_without_tool",
  sicherung_nicht_wiederherstellbar: "backup_not_restorable",
};

/** Health answer of API v1 `GET /gesundheit`, mapped to the v2 shape. wire-compat, remove after 2.0.0. */
export function healthFromV1(j: Record<string, unknown>): Record<string, unknown> {
  const status = j.status === "eingeschraenkt" ? "limited" : j.status;
  const setup = j.einrichtung === "offen" ? "open" : j.einrichtung === "fertig" ? "done" : j.einrichtung;
  const reasons = Array.isArray(j.gruende) ? j.gruende.map((r) => LEGACY_HEALTH_REASONS[String(r)] ?? r) : undefined;
  return {
    status, version: j.version, runtime_seconds: j.laufzeit_sekunden, catalog_ready: j.katalog_bereit, setup, reasons,
  };
}

const LEGACY_STATES: Record<string, string> = { hinweis: "hint" };

/** `cinevia-server diagnose --json` of server 1.0 (German keys), mapped to the English shape. remove after 2.0.0. */
export function diagnosisFromV1(j: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!Array.isArray(j.punkte)) return undefined;
  return {
    version: j.version, system: j.system, time: j.zeit, problems: j.probleme, hints: j.hinweise,
    warnings: j.warnungen,
    points: (j.punkte as Array<Record<string, unknown>>).map((p) => ({
      area: p.bereich, name: p.name, state: LEGACY_STATES[String(p.stand)] ?? p.stand, text: p.text,
      next_step: p.naechsterSchritt ?? p.naechster_schritt,
    })),
  };
}
