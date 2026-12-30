/** Fixed addresses and names, in one place. */
import { InputError } from "./ssh.js";

export const VERSION = "1.2.0";

export const RELEASES = "https://github.com/cinevia-app/cinevia/releases/latest/download";
export const RELEASE_API = "https://api.github.com/repos/cinevia-app/cinevia/releases/latest";
export const COMPOSE_URL = "https://raw.githubusercontent.com/cinevia-app/cinevia/main/compose.example.yml";
export const ISSUES = "https://github.com/cinevia-app/cinevia/issues";
export const DOCS_INSTALL = {
  en: "https://github.com/cinevia-app/cinevia/blob/main/docs/installation.md",
  de: "https://github.com/cinevia-app/cinevia/blob/main/docs/installation.de.md",
} as const;
export const APP_STORE = "https://apps.apple.com/app/id6846833034";
/** Guide and tools for backing up discs. */
export const DISCS_REPO = "https://github.com/cinevia-app/cinevia-sichern";
export const DISCS_DOCS = `${DISCS_REPO}/blob/main/docs`;
export const DOCS_REMOTE = {
  en: "https://github.com/cinevia-app/cinevia/blob/main/docs/remote-access.md",
  de: "https://github.com/cinevia-app/cinevia/blob/main/docs/remote-access.de.md",
} as const;
export const PORT = 8443;
/** Bonjour service type of the Cinevia server (`_cinevia._tcp`). */
export const BONJOUR_SERVICE = "cinevia";

/**
 * Where the release lives (install.sh, SHA256SUMS, archives). Default: latest on GitHub. CINEVIA_SETUP_URL sets
 * another source (for example a mirror before publishing); install.sh then gets it as --url.
 */
export function releaseSource(env: NodeJS.ProcessEnv = process.env): { base: string; custom: boolean } {
  const u = env.CINEVIA_SETUP_URL?.trim().replace(/\/+$/, "");
  if (!u) return { base: RELEASES, custom: false };
  if (!/^(https?|file):\/\/[A-Za-z0-9._~:\/@%+-]+$/.test(u)) throw new InputError("error.badSetupUrl", { url: JSON.stringify(u) });
  return { base: u, custom: true };
}
