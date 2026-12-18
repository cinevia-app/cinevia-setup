import { type Runner, type Target, InputError, commandForUser, explainError, notInstalled, sshTarget, sudoNeedsPassword, truncate, validateTarget } from "../ssh.js";
import { type Language, confirmFirst, tr } from "../i18n.js";
import { PORT } from "../constants.js";
import { CURRENT, preferCurrent } from "../server-cli.js";
import { LEGACY_PAIRING_LABELS, LEGACY_PRODUCT_NAME, LEGACY_V1 } from "../legacy-v1/index.js";

export const PAIR_ACTIONS = ["show", "wait", "web-link", "confirm"] as const;
export type PairAction = (typeof PAIR_ACTIONS)[number];

export interface Pairing { device: string; code: string; deviceId?: string; validity?: string; }

const ID_LABELS = ["Identifier", "ID", "Device ID", ...LEGACY_PAIRING_LABELS.deviceId];
const VALIDITY_LABELS = ["Valid", "Expires", ...LEGACY_PAIRING_LABELS.validity];

function labelled(line: string, labels: string[]): string | undefined {
  const m = /^\s+([A-Za-z ]+):\s+(.*)$/.exec(line);
  return m && labels.includes(m[1].trim()) ? m[2].trim() : undefined;
}

/** Reads the output of `cinevia-server pairing` (also of server 1.0): device line, then Code/ID/Valid. */
export function parsePairings(s: string): Pairing[] {
  const list: Pairing[] = [];
  let current: Pairing | undefined;
  for (const line of s.split("\n")) {
    const device = /^\s{2}(".*)$/.exec(line);
    if (device && !line.trimStart().startsWith("sudo")) { current = { device: device[1].trim(), code: "" }; list.push(current); continue; }
    if (!current) continue;
    const code = /^\s+Code:\s+([0-9]{3}) ?([0-9]{3})/.exec(line);
    if (code) { current.code = code[1] + code[2]; continue; }
    const id = labelled(line, ID_LABELS);
    if (id !== undefined) { current.deviceId = id.split(/\s{2,}/)[0]; continue; }
    const valid = labelled(line, VALIDITY_LABELS);
    if (valid !== undefined) current.validity = valid;
  }
  return list.filter((x) => x.code);
}

/** One-time sign-in links printed by `cinevia-server web-link`. */
export function parseLinks(s: string): string[] {
  return [...s.matchAll(/https?:\/\/\S+\/web\/#\/\S+/g)].map((m) => m[0]);
}

/** The command for an action; picks the English sub-commands if the installed server knows them. */
export function pairCommand(action: PairAction, code?: string): string {
  const both = (f: (n: typeof CURRENT) => string) => preferCurrent(CURRENT.pairing, f(CURRENT), f(LEGACY_V1));
  switch (action) {
    case "show": return both((n) => `sudo -n cinevia-server ${n.pairing}`);
    case "wait": return both((n) => `sudo -n cinevia-server ${n.pairing} ${n.pairingWait}`);
    case "web-link": return `sudo -n cinevia-server ${CURRENT.webLink}`;
    case "confirm": {
      const c = (code ?? "").replace(/\D/g, "");
      if (c.length !== 6) throw new InputError("error.badCode");
      return both((n) => `sudo -n cinevia-server ${n.pairing} ${n.pairingConfirm} ${c}`);
    }
  }
}

export async function pairDevice(ssh: Runner, target: Target, action: PairAction = "show", code: string | undefined, lang: Language = "en"): Promise<string> {
  const t = validateTarget(target);
  const command = pairCommand(action, code);
  const browser = `https://${t.host}:${PORT}/web/`;
  const out = await ssh.run(t, command, { timeoutMs: action === "wait" ? 330_000 : 30_000 });
  const parts = [tr(lang, "pair.ran", { target: sshTarget(t) }), "```sh", command, "```"];
  if (sudoNeedsPassword(out)) {
    parts.push(tr(lang, "pair.sudoPassword"), "```sh", commandForUser(t, command.replaceAll("sudo -n ", "sudo ")), "```",
      tr(lang, "pair.orBrowser", { url: browser }));
    return parts.join("\n") + confirmFirst(lang);
  }
  if (out.code !== 0 && notInstalled(out)) {
    parts.push(tr(lang, "pair.notInstalled", { legacyName: LEGACY_PRODUCT_NAME }));
    return parts.join("\n") + confirmFirst(lang, "install");
  }
  const output = truncate([out.stdout, out.stderr].filter((s) => s.trim()).join("\n"), 40);
  parts.push("```", output || tr(lang, "common.noOutput"), "```");
  if (out.code !== 0) {
    const reason = explainError(out, lang);
    if (reason) parts.push(reason);
  }
  if (action === "web-link") {
    const links = parseLinks(out.stdout);
    if (links.length) parts.push(tr(lang, "pair.link", { url: links[0] }), tr(lang, "pair.linkWarning"));
  } else {
    const waiting = parsePairings(out.stdout);
    if (waiting.length) {
      parts.push(tr(lang, "pair.waiting"),
        ...waiting.map((x) => `- ${x.device}: ${tr(lang, "pair.code", { code: `${x.code.slice(0, 3)} ${x.code.slice(3)}` })}` +
          `${x.deviceId ? `, ${tr(lang, "pair.deviceId", { id: x.deviceId })}` : ""}${x.validity ? ` (${x.validity})` : ""}`),
        tr(lang, "pair.howTo"));
    } else if (action !== "confirm" && out.code === 0) {
      parts.push(tr(lang, "pair.noneWaiting"));
    }
  }
  parts.push(tr(lang, "pair.alsoBrowser", { url: browser }));
  return parts.join("\n") + confirmFirst(lang, action === "confirm" ? undefined : tr(lang, "pair.next"));
}
