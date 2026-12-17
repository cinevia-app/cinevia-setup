/** Feste Adressen und Namen; eine Stelle zum Anpassen. */
export const RELEASES = "https://github.com/cinevia-app/cinevia/releases/latest/download";

/**
 * Ort der Freigabe (install.sh, SHA256SUMS, Archive). Standard: neueste auf GitHub. CINEVIA_SETUP_URL setzt eine
 * andere Quelle (etwa ein eigener Spiegel vor der Veroeffentlichung); install.sh bekommt sie dann als --url.
 */
export function freigabeQuelle(env: NodeJS.ProcessEnv = process.env): { basis: string; eigen: boolean } {
  const u = env.CINEVIA_SETUP_URL?.trim().replace(/\/+$/, "");
  if (!u) return { basis: RELEASES, eigen: false };
  if (!/^(https?|file):\/\/[A-Za-z0-9._~:\/@%+-]+$/.test(u)) throw new Error(`CINEVIA_SETUP_URL ungueltig: ${JSON.stringify(u)}`);
  return { basis: u, eigen: true };
}
export const RELEASE_API = "https://api.github.com/repos/cinevia-app/cinevia/releases/latest";
export const COMPOSE_URL = "https://raw.githubusercontent.com/cinevia-app/cinevia/main/compose.beispiel.yml";
export const DOKU_INSTALLATION = "https://github.com/cinevia-app/cinevia/blob/main/docs/installation.md";
export const DOKU_INSTALLATION_EN = "https://github.com/cinevia-app/cinevia/blob/main/docs/installation.en.md";
export const ISSUES = "https://github.com/cinevia-app/cinevia/issues";
/** Platzhalter, bis die App im Store steht. / Placeholder until the app is listed. */
export const APP_STORE = "https://apps.apple.com/app/cinevia/id0000000000";
export const PORT = 8443;
export const BONJOUR = ["cinevia", "filmhort"] as const;
export const VERSION = "1.0.0";
