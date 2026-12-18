import { type Runner, type Target, explainError, notInstalled, sshTarget, truncate, validateTarget } from "../ssh.js";
import { type Language, confirmFirst, tr } from "../i18n.js";
import { ISSUES, PORT } from "../constants.js";
import { CURRENT } from "../server-cli.js";
import { LEGACY_V1, diagnosisFromV1, healthFromV1 } from "../legacy-v1/index.js";

export type CheckState = "ok" | "hint" | "problem";
/** Shape of `cinevia-server diagnose --json` (server repository, Diagnosis); keys snake_case. */
export interface DiagnosisPoint { area: string; name: string; state: CheckState; text: string; nextStep?: string; }
export interface Diagnosis { version: string; system: string; time: string; problems: number; hints: number; points: DiagnosisPoint[]; warnings: string[]; }

/** `GET /api/v2/health` (Health in the server's protocol/openapi.yaml; v1 mapped), asked on the machine itself. */
export interface Health { api: "v2" | "v1"; status: string; version?: string; uptimeSeconds?: number; setup?: string; reasons: string[]; }

const MARKER = "@@cinevia-setup:health@@";

/**
 * Diagnosis (with sudo complete; without password-less sudo the same diagnosis without root, which then says what
 * it could not check), then the health endpoint of the HTTP API: v2 first, v1 for servers 1.0.
 */
export function statusCommand(port = PORT): string {
  const diagnose = `{ sudo -n cinevia-server ${CURRENT.diagnoseJson} 2>/dev/null || cinevia-server ${CURRENT.diagnoseJson}; }`;
  const urls = [CURRENT, LEGACY_V1].flatMap((n) => ["https", "http"].map((s) => `${s}://127.0.0.1:${port}${n.api.base}${n.api.health}`));
  const health = `for u in ${urls.join(" ")}; do curl -fsk --max-time 5 "$u" 2>/dev/null && echo && echo "@@url=$u" && break; done`;
  return `${diagnose}; echo; echo '${MARKER}'; ${health}; true`;
}

function str(x: unknown, fallback = ""): string {
  return x === undefined || x === null ? fallback : String(x);
}

export function parseDiagnosis(s: string): Diagnosis | undefined {
  const start = s.indexOf("{");
  if (start < 0) return undefined;
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(s.slice(start)) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  const j = Array.isArray(raw.points) ? raw : diagnosisFromV1(raw);
  if (!j || !Array.isArray(j.points)) return undefined;
  return {
    version: str(j.version, "?"), system: str(j.system, "?"), time: str(j.time),
    problems: Number(j.problems ?? 0), hints: Number(j.hints ?? 0),
    points: (j.points as Array<Record<string, unknown>>).map((c) => ({
      area: str(c.area), name: str(c.name), state: str(c.state) as CheckState, text: str(c.text),
      nextStep: c.next_step === undefined && c.nextStep === undefined ? undefined : str(c.next_step ?? c.nextStep),
    })),
    warnings: Array.isArray(j.warnings) ? j.warnings.map(String) : [],
  };
}

export function parseHealth(s: string): Health | undefined {
  const url = /@@url=(\S+)/.exec(s)?.[1];
  const line = s.split("\n").find((l) => l.trim().startsWith("{"));
  if (!url || !line) return undefined;
  try {
    const raw = JSON.parse(line) as Record<string, unknown>;
    const v1 = url.includes(`${LEGACY_V1.api.base}/`);
    const j = v1 ? healthFromV1(raw) : raw;
    return {
      api: v1 ? "v1" : "v2", status: str(j.status, "?"), version: j.version === undefined ? undefined : str(j.version),
      uptimeSeconds: typeof j.runtime_seconds === "number" ? j.runtime_seconds : undefined,
      setup: j.setup === undefined ? undefined : str(j.setup),
      reasons: Array.isArray(j.reasons) ? j.reasons.map(String) : [],
    };
  } catch {
    return undefined;
  }
}

const MARK: Record<string, string> = { ok: "ok  ", hint: "HINT", problem: "PROB" };

export function summarize(d: Diagnosis, lang: Language = "en"): string {
  const order = [...d.points.filter((p) => p.state === "problem"), ...d.points.filter((p) => p.state === "hint"), ...d.points.filter((p) => p.state === "ok")];
  const lines = [
    `Cinevia ${d.version}, ${d.system}${d.time ? `, ${d.time}` : ""}`,
    d.problems === 0 && d.hints === 0 ? tr(lang, "status.allFine") : tr(lang, "status.counts", { problems: d.problems, hints: d.hints }),
    "",
  ];
  for (const p of order) {
    lines.push(`${MARK[p.state] ?? p.state}  ${p.area}/${p.name}: ${p.text}`);
    if (p.nextStep && p.state !== "ok") lines.push(`      -> ${p.nextStep}`);
  }
  if (d.warnings.length) lines.push("", tr(lang, "status.warnings"), ...d.warnings.slice(-5).map((w) => `  ${w}`));
  if (d.problems > 0) lines.push("", tr(lang, "status.report", { issues: ISSUES, command: `sudo cinevia-server ${CURRENT.diagnoseReport}` }));
  return lines.join("\n");
}

export function describeHealth(h: Health, lang: Language = "en"): string {
  const uptime = h.uptimeSeconds === undefined ? "?" : `${Math.round(h.uptimeSeconds / 60)} min`;
  const parts = [tr(lang, "status.health", { api: h.api, status: h.status, version: h.version ?? "?", uptime })];
  if (h.setup === "open") parts.push(tr(lang, "status.setupOpen"));
  if (h.reasons.length) parts.push(tr(lang, "status.reasons", { reasons: h.reasons.join(", ") }));
  if (h.api === "v1") parts.push(tr(lang, "status.apiV1"));
  return parts.join(" ");
}

export async function status(ssh: Runner, target: Target, lang: Language = "en", port = PORT): Promise<{ text: string; diagnosis?: Diagnosis; health?: Health }> {
  const t = validateTarget(target);
  const out = await ssh.run(t, statusCommand(port), { timeoutMs: 60_000 });
  const [diagOut, healthOut = ""] = out.stdout.split(MARKER);
  const d = parseDiagnosis(diagOut);
  const h = parseHealth(healthOut);
  const healthLine = h ? `\n\n${describeHealth(h, lang)}` : "";
  if (!d) {
    if (notInstalled(out)) {
      // Docker installs have no cinevia-server on the host; the API still answers.
      if (h) {
        return { health: h, text: tr(lang, "status.onlyApi", { target: sshTarget(t) }) + healthLine + confirmFirst(lang, tr(lang, "status.nextPair")) };
      }
      return { text: tr(lang, "status.notInstalled", { target: sshTarget(t) }) + confirmFirst(lang, "install") };
    }
    const reason = explainError(out, lang) ?? truncate(out.stderr || diagOut, 15);
    return { health: h, text: tr(lang, "status.noDiagnosis", { target: sshTarget(t), reason }) + healthLine + confirmFirst(lang) };
  }
  return {
    diagnosis: d, health: h,
    text: `${tr(lang, "status.head", { target: sshTarget(t) })}\n\n${summarize(d, lang)}${healthLine}` + confirmFirst(lang, tr(lang, "status.next")),
  };
}
