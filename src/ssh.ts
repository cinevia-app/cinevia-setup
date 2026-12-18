import { spawn } from "node:child_process";
import { type Language, type MessageKey, type Vars, tr } from "./i18n.js";
import { LOCALIZED_NOT_FOUND } from "./legacy-v1/index.js";

/** Result of a command on the target machine. */
export interface CommandOutput {
  code: number;
  stdout: string;
  stderr: string;
}

export interface Target {
  host: string;
  user?: string;
}

/** Runs a command on the target machine; replaced by a fake in tests. */
export interface Runner {
  run(target: Target, command: string, options?: { timeoutMs?: number }): Promise<CommandOutput>;
}

/** Invalid input from the assistant; the message is translated when the tool answers. */
export class InputError extends Error {
  constructor(readonly key: MessageKey, readonly vars: Vars = {}) {
    super(tr("en", key, vars));
  }
  localized(lang: Language | undefined): string {
    return tr(lang, this.key, this.vars);
  }
}

// Host name, IPv4/IPv6 or alias from ~/.ssh/config; never starting with "-" (ssh would take it as an option).
const HOST = /^[A-Za-z0-9_:][A-Za-z0-9_.:%-]{0,252}$/;
const USER = /^[a-z_][a-z0-9_.-]{0,31}\$?$/i;

export function validateTarget(target: Target): Target {
  if (!HOST.test(target.host)) throw new InputError("error.badHost", { host: JSON.stringify(target.host) });
  if (target.user !== undefined && target.user !== "" && !USER.test(target.user)) {
    throw new InputError("error.badUser", { user: JSON.stringify(target.user) });
  }
  return { host: target.host, user: target.user || undefined };
}

/** Single-quotes a string for the POSIX shell on the target machine. */
export function sq(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function sshTarget(target: Target): string {
  return target.user ? `${target.user}@${target.host}` : target.host;
}

/** How the user runs the same command themselves (with -t, so sudo can ask for the password). */
export function commandForUser(target: Target, command: string): string {
  return `ssh -t ${sshTarget(target)} ${sq(command)}`;
}

/** Marker appended to stderr when the time limit kills ssh; explainError recognises it. */
export const TIMEOUT_MARKER = "[cinevia-setup: time limit exceeded]";

/**
 * System ssh with the user's keys and ~/.ssh/config. BatchMode: ssh never asks for a password; without a key it
 * fails with an error instead of hanging at a prompt.
 */
export class SystemSsh implements Runner {
  constructor(private readonly program = process.env.CINEVIA_SETUP_SSH || "ssh") {}

  run(target: Target, command: string, options: { timeoutMs?: number } = {}): Promise<CommandOutput> {
    const t = validateTarget(target);
    const args = [
      "-o", "BatchMode=yes",
      "-o", "ConnectTimeout=10",
      "-o", "StrictHostKeyChecking=accept-new",
      "-T", "--", sshTarget(t), command,
    ];
    const timeout = options.timeoutMs ?? 60_000;
    return new Promise((done) => {
      const p = spawn(this.program, args, { stdio: ["ignore", "pipe", "pipe"] });
      let stdout = "", stderr = "";
      const limit = 4 << 20;
      p.stdout.on("data", (d: Buffer) => { if (stdout.length < limit) stdout += d.toString("utf8"); });
      p.stderr.on("data", (d: Buffer) => { if (stderr.length < limit) stderr += d.toString("utf8"); });
      const timer = setTimeout(() => { stderr += `\n${TIMEOUT_MARKER} ${Math.round(timeout / 1000)} s`; p.kill("SIGTERM"); }, timeout);
      p.on("error", (e) => { clearTimeout(timer); done({ code: 127, stdout, stderr: stderr + String(e) }); });
      p.on("close", (code) => { clearTimeout(timer); done({ code: code ?? 255, stdout, stderr }); });
    });
  }
}

const SUDO_PASSWORD = /sudo: (a password is required|a terminal is required|no tty present)/i;

/** Turns common ssh/sudo/curl errors into one sentence for non-experts. */
export function explainError(out: CommandOutput, lang: Language | undefined): string | undefined {
  const e = out.stderr;
  const say = (key: MessageKey) => tr(lang, key);
  if (/Permission denied \(publickey|Permission denied, please try again|Too many authentication failures/i.test(e)) return say("error.sshKey");
  if (/Could not resolve hostname|Name or service not known|nodename nor servname/i.test(e)) return say("error.resolve");
  if (/Connection refused/i.test(e)) return say("error.sshOff");
  if (/timed out|Operation timed out|No route to host/i.test(e) || e.includes(TIMEOUT_MARKER)) return say("error.noAnswer");
  if (/Host key verification failed|REMOTE HOST IDENTIFICATION HAS CHANGED/i.test(e)) return say("error.hostKey");
  if (SUDO_PASSWORD.test(e)) return say("error.sudoPassword");
  if (/curl: \(22\).*\b404\b/.test(e)) return say("error.download404");
  if (out.code === 127 && /ENOENT/.test(e)) return say("error.noSsh");
  return undefined;
}

/** Whether cinevia-server is missing on the machine (English and localized messages from bash and sudo). */
export function notInstalled(out: CommandOutput): boolean {
  const text = out.stderr + "\n" + out.stdout;
  return /cinevia-server: (command not found|not found|No such file)/i.test(text) ||
    LOCALIZED_NOT_FOUND.some((m) => text.includes(`cinevia-server: ${m}`));
}

/** Whether sudo failed for lack of a password (the tool then shows the command to run by hand). */
export function sudoNeedsPassword(out: CommandOutput): boolean {
  return SUDO_PASSWORD.test(out.stderr);
}

/** Shortens long output to its last lines. */
export function truncate(s: string, lines = 60): string {
  const l = s.replace(/\s+$/, "").split("\n");
  return l.length <= lines ? l.join("\n") : [`[... ${l.length - lines} lines cut]`, ...l.slice(-lines)].join("\n");
}
