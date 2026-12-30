/**
 * Names this tool uses on the Cinevia server: command line of `cinevia-server`, options of install.sh, the
 * compose file and the HTTP API. `CURRENT` is the English interface (server 1.1 and later); servers 1.0.x
 * understand only the names in src/legacy-v1 (`LEGACY_V1`). Commands sent to the machine pick the right set
 * on the machine itself, so one call works with old and new servers.
 */
export interface ServerNames {
  /** `cinevia-server <pairing>`: lists devices waiting to pair, with code. */
  pairing: string;
  /** Flag of `pairing`: wait up to 5 minutes for a device. */
  pairingWait: string;
  /** Sub-command of `pairing`: confirm (approve) a waiting device by its code. */
  pairingConfirm: string;
  /** `cinevia-server <webLink>`: one-time sign-in link for the web interface. */
  webLink: string;
  /** Diagnosis as JSON, and the bug report variant. */
  diagnoseJson: string;
  diagnoseReport: string;
  /** Creates an API token for an assistant, run as the service user. */
  tokenCreate: string;
  /** Options of install.sh. */
  install: { nonInteractive: string; pairingWait: string; source: string; url: string; dryRun: string; port: string };
  /** Docker Compose file in the server repository and its variable for the film folder. */
  compose: { file: string; filmsVariable: string };
  /** HTTP API: health endpoint below the API base. */
  api: { base: string; health: string };
  /** Routes of the web interface, `/web/#/<route>`. */
  web: { pairing: string };
}

export const CURRENT: ServerNames = {
  pairing: "pairing",
  pairingWait: "--wait",
  pairingConfirm: "confirm",
  webLink: "web-link",
  diagnoseJson: "diagnose --json",
  diagnoseReport: "diagnose --report",
  tokenCreate: "token create --data /var/lib/cinevia --name AI --permissions read,play,control,maintain,manage",
  install: { nonInteractive: "--non-interactive", pairingWait: "--pairing-wait", source: "--source", url: "--url", dryRun: "--dry-run", port: "--port" },
  compose: { file: "compose.example.yml", filmsVariable: "FILMS" },
  api: { base: "/api/v2", health: "/health" },
  web: { pairing: "pairing" },
};

/**
 * Runs `current` if the installed cinevia-server knows the sub-command `probe` (asked via --help, no root
 * needed), otherwise `legacy`. If cinevia-server is missing, `legacy` runs and fails with "command not found",
 * which the tools recognise.
 */
export function preferCurrent(probe: string, current: string, legacy: string): string {
  if (current === legacy) return current;
  return `if cinevia-server ${probe} --help >/dev/null 2>&1; then ${current}; else ${legacy}; fi`;
}
