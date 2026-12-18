import { type Runner, type Target, explainError, sshTarget, validateTarget } from "../ssh.js";
import { type Language, type MessageKey, type Vars, confirmFirst, tr } from "../i18n.js";
import { PORT } from "../constants.js";
import { LEGACY_CHECK_LINES, LEGACY_PRODUCT_NAME } from "../legacy-v1/index.js";
import type { Method } from "./install.js";

/**
 * Read-only: a shell script that prints one key=value per line. Runs without root.
 */
export const CHECK_SCRIPT = [
  `echo "kernel=$(uname -s)"`,
  `echo "arch=$(uname -m)"`,
  `echo "os=$( (. /etc/os-release 2>/dev/null && printf '%s' "$PRETTY_NAME") )"`,
  `echo "os_id=$( (. /etc/os-release 2>/dev/null && printf '%s %s' "$ID" "$ID_LIKE") )"`,
  `echo "hostname=$(hostname 2>/dev/null)"`,
  `echo "memory_kb=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null)"`,
  `echo "free_usr_local_mb=$(df -Pm /usr/local 2>/dev/null | awk 'NR==2 {print $4}')"`,
  `echo "free_var_lib_mb=$(df -Pm /var/lib 2>/dev/null | awk 'NR==2 {print $4}')"`,
  `echo "systemd=$(systemctl --version 2>/dev/null | awk 'NR==1 {print $2}')"`,
  `echo "systemd_running=$([ -d /run/systemd/system ] && echo yes || echo no)"`,
  `echo "cinevia_binary=$(command -v cinevia-server 2>/dev/null)"`,
  `echo "cinevia_service=$(systemctl is-active cinevia-server 2>/dev/null)"`,
  `echo "cinevia_data=$([ -d /var/lib/cinevia ] && echo yes || echo no)"`,
  ...LEGACY_CHECK_LINES,
  `echo "port_${PORT}=$( (ss -Hltn 2>/dev/null || netstat -ltn 2>/dev/null) | awk '{for(i=1;i<=NF;i++) if ($i ~ /:${PORT}$/) {print "in_use"; exit}}')"`,
  `echo "docker=$(command -v docker 2>/dev/null)"`,
  `echo "ffmpeg=$(command -v ffmpeg 2>/dev/null)"`,
  `echo "curl=$(command -v curl 2>/dev/null)"`,
  `echo "dpkg=$(command -v dpkg 2>/dev/null)"`,
  `echo "sudo_nopasswd=$(sudo -n true 2>/dev/null && echo yes || echo no)"`,
  `echo "disks=$(df -P -x tmpfs -x devtmpfs -x squashfs -x overlay 2>/dev/null | awk 'NR>1 && $2>8000000 && $6!="/" && $6 !~ "^/(boot|run|sys|proc|dev|snap|var/lib/docker)" {printf "%s ", $6}')"`,
].join("; ");

export type State = "ok" | "hint" | "problem";
export interface Item { name: string; state: State; text: string; }

export interface Assessment {
  values: Record<string, string>;
  items: Item[];
  suitable: boolean;
  recommendation: Method | "none";
  /** Existing installation: current, under the former product name, or none. */
  existing: "cinevia" | "legacy" | "none";
}

export function parseValues(output: string): Record<string, string> {
  const w: Record<string, string> = {};
  for (const line of output.split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) w[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return w;
}

export function assess(w: Record<string, string>, lang: Language = "en"): Assessment {
  const items: Item[] = [];
  const add = (name: string, state: State, key: MessageKey, vars: Vars = {}) => items.push({ name, state, text: tr(lang, key, vars) });
  const linux = w.kernel === "Linux";
  items.push({ name: "system", state: linux ? "ok" : "problem", text: w.os || w.kernel || "?" });
  if (!linux) add("system", "problem", "check.notLinux");
  const id = (w.os_id || "").split(/\s+/);
  if (linux && !id.some((x) => ["debian", "ubuntu", "raspbian"].includes(x))) add("system", "hint", "check.otherDistro");
  const arch = w.arch || "";
  const arch64 = /^(aarch64|arm64|x86_64|amd64)$/.test(arch);
  if (arch64) add("architecture", "ok", "check.arch64", { arch });
  else if (/^armv[67]/.test(arch)) add("architecture", "problem", "check.arch32", { arch });
  else add("architecture", "problem", "check.archUnsupported", { arch: arch || "?" });

  const kb = Number(w.memory_kb || 0);
  if (kb > 0) {
    const mb = Math.round(kb / 1024);
    add("memory", mb < 900 ? "hint" : "ok", mb < 900 ? "check.memoryLow" : "check.memory", { mb });
  }
  for (const [key, path] of [["free_usr_local_mb", "/usr/local"], ["free_var_lib_mb", "/var/lib"]] as const) {
    const free = Number(w[key]);
    if (w[key] === undefined || w[key] === "" || Number.isNaN(free)) continue;
    add("disk", free < 200 ? "problem" : "ok", free < 200 ? "check.diskLow" : "check.disk", { path, mb: free });
  }
  const sd = Number(w.systemd || 0);
  const systemdRunning = w.systemd_running === "yes";
  if (!systemdRunning) add("systemd", "hint", "check.noSystemd");
  else if (sd < 248) add("systemd", "hint", "check.systemdOld", { version: sd || "?" });
  else add("systemd", "ok", "check.systemd", { version: sd });

  let existing: Assessment["existing"] = "none";
  if (w.cinevia_binary || w.cinevia_data === "yes" || w.cinevia_service === "active") {
    existing = "cinevia";
    add("installation", "hint", "check.installed", { service: w.cinevia_service || "?" });
  } else if (w.legacy_binary || w.legacy_data === "yes" || w.legacy_service === "active") {
    existing = "legacy";
    add("installation", "hint", "check.legacyInstalled", { legacyName: LEGACY_PRODUCT_NAME });
  } else {
    add("installation", "ok", "check.notInstalled");
  }
  if (w[`port_${PORT}`] === "in_use") {
    const own = existing !== "none" && (w.cinevia_service === "active" || w.legacy_service === "active");
    add("port", own ? "ok" : "hint", own ? "check.portOwn" : "check.portBusy", { port: PORT });
  } else {
    add("port", "ok", "check.portFree", { port: PORT });
  }
  if (!w.curl) add("tools", "hint", "check.noCurl");
  if (!w.ffmpeg) add("tools", "hint", "check.noFfmpeg");
  add("sudo", w.sudo_nopasswd === "yes" ? "ok" : "hint", w.sudo_nopasswd === "yes" ? "check.sudoOk" : "check.sudoPassword");
  if (w.disks) add("disks", "ok", "check.disks", { disks: w.disks });

  const suitable = !items.some((x) => x.state === "problem");
  let recommendation: Assessment["recommendation"] = "none";
  if (suitable && systemdRunning) recommendation = "script";
  else if (linux && arch64 && w.docker) recommendation = "docker";
  if (!linux && w.docker) recommendation = "docker";
  return { values: w, items, suitable: suitable || recommendation === "docker", recommendation, existing };
}

const MARK: Record<State, string> = { ok: "ok  ", hint: "HINT", problem: "PROB" };

export async function checkMachine(ssh: Runner, target: Target, lang: Language = "en"): Promise<{ text: string; assessment?: Assessment }> {
  const t = validateTarget(target);
  const out = await ssh.run(t, CHECK_SCRIPT, { timeoutMs: 30_000 });
  if (out.code !== 0 && !out.stdout.includes("kernel=")) {
    const reason = explainError(out, lang) ?? out.stderr.trim();
    return { text: tr(lang, "check.noConnection", { target: sshTarget(t), reason }) + confirmFirst(lang) };
  }
  const a = assess(parseValues(out.stdout), lang);
  const lines = a.items.map((x) => `${MARK[x.state]}  ${x.name}: ${x.text}`);
  const advice = {
    script: tr(lang, "check.recommendScript"),
    deb: "",
    docker: tr(lang, "check.recommendDocker"),
    none: tr(lang, "check.unsuitable"),
  }[a.recommendation];
  return {
    text: `${tr(lang, "check.head", { target: sshTarget(t) })}\n\n${lines.join("\n")}\n\n${advice}` + confirmFirst(lang, tr(lang, "check.next")),
    assessment: a,
  };
}
