import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { z } from "zod";
import { type Runner, InputError, SystemSsh } from "./ssh.js";
import { type Browser, BonjourBrowser, findServers } from "./tools/find-servers.js";
import { DISCS, discGuide } from "./tools/disc-guide.js";
import { TOPICS, explain } from "./tools/explain.js";
import { checkMachine } from "./tools/check-machine.js";
import { METHODS, install } from "./tools/install.js";
import { PAIR_ACTIONS, pairDevice } from "./tools/pair.js";
import { status } from "./tools/status.js";
import { help } from "./tools/help.js";
import { MAINTAIN, SERVICES, logs, maintain } from "./tools/maintain.js";
import { nextSteps } from "./tools/next-steps.js";
import { type Language, LANGUAGES, tr } from "./i18n.js";
import { PORT, VERSION } from "./constants.js";
import { withLegacyToolAliases } from "./legacy-v1/tool-aliases.js";

export interface Dependencies {
  ssh?: Runner;
  browser?: Browser;
}

/** The tools in their recommended order. */
export const TOOL_NAMES = ["explain", "check_machine", "install", "find_servers", "pair_device", "status", "next_steps", "disc_guide", "help", "logs", "maintain"] as const;

const language = z.enum(LANGUAGES).optional().describe("Answer language: en (default) or de. Use the user's language.");
const host = z.string().min(1).max(253).describe("Host name, IP address or alias from ~/.ssh/config (e.g. raspberrypi.local)");
const user = z.string().max(32).optional().describe("SSH user (empty: from ~/.ssh/config or the current user)");

function text(s: string) {
  return { content: [{ type: "text" as const, text: s }] };
}

async function safe(lang: Language | undefined, f: () => Promise<string>) {
  try {
    return text(await f());
  } catch (e) {
    if (e instanceof InputError) return { ...text(e.localized(lang)), isError: true };
    return { ...text(tr(lang, "error.generic", { message: e instanceof Error ? e.message : String(e) })), isError: true };
  }
}

/** MCP server that also accepts the German tool names of version 1.0 (hidden, see src/legacy-v1). */
export class SetupServer extends McpServer {
  override connect(transport: Transport): Promise<void> {
    return super.connect(withLegacyToolAliases(transport));
  }
}

export function createServer(deps: Dependencies = {}): SetupServer {
  const ssh = deps.ssh ?? new SystemSsh();
  const browser = deps.browser ?? new BonjourBrowser();
  const server = new SetupServer(
    { name: "cinevia-setup", title: "Cinevia Setup", version: VERSION },
    {
      instructions:
        "Helps to understand, install and set up Cinevia (home network film server). Order: explain, check_machine, " +
        "install (plan, then dry run, then for real - each only after the user's OK), find_servers, pair_device, status, next_steps. " +
        "Every other question about Cinevia (app, films, playback, sound, profiles, privacy, errors): help, instead of answering from memory. " +
        "Problems with the service: status, then logs. Questions about reading or backing up DVD, Blu-ray, 4K UHD or HD DVD discs: call disc_guide instead of answering from memory. " +
        "Never ask for passwords; the user types sudo passwords in their own terminal. Pass language=de to answer in German.",
    },
  );

  server.registerTool("explain", {
    title: "Explain Cinevia",
    description: "What Cinevia is, what you need (machine on the home network, films as files, app), the steps, the apps, watching away from home (remote_access) and privacy.",
    inputSchema: { topic: z.enum(TOPICS).optional().describe("Single topic"), language },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => safe(a.language, async () => explain(a.language, a.topic)));

  server.registerTool("check_machine", {
    title: "Check machine",
    description: "Checks via SSH (system ssh, the user's keys, read only) OS, architecture, memory, disk, systemd, an existing " +
      "Cinevia installation (also under its former name) and port 8443; recommends an install method.",
    inputSchema: { host, user, language },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => safe(a.language, async () => (await checkMachine(ssh, { host: a.host, user: a.user }, a.language)).text));

  server.registerTool("install", {
    title: "Install Cinevia",
    description:
      "Installs Cinevia via an official method (method: script = install.sh, deb = Debian package, docker = Docker Compose). " +
      "Without confirmed=true it only shows the command. dry_run=true (default) changes nothing (install.sh dry run, apt --simulate, compose config). " +
      "Real installation only with dry_run=false and confirmed=true, after the user saw and approved the command.",
    inputSchema: {
      host, user,
      film_folder: z.string().max(4096).optional().describe("Absolute folder with the films on the machine (e.g. /srv/films); required for docker"),
      method: z.enum(METHODS).default("script").describe("Install method"),
      dry_run: z.boolean().default(true).describe("Only check, change nothing"),
      confirmed: z.boolean().default(false).describe("The user approved the command shown"),
      port: z.number().int().min(1).max(65535).optional().describe(`Port other than ${PORT} (method=script only)`),
      language,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, async (a) => safe(a.language, () => install(ssh, {
    target: { host: a.host, user: a.user }, method: a.method, filmFolder: a.film_folder, dryRun: a.dry_run, confirmed: a.confirmed, port: a.port,
  }, a.language)));

  server.registerTool("find_servers", {
    title: "Find servers",
    description: "Finds Cinevia servers on the local network via Bonjour/mDNS (also servers of older versions).",
    inputSchema: { seconds: z.number().int().min(1).max(20).default(4).describe("Browse time"), language },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => safe(a.language, async () => (await findServers(browser, a.language, a.seconds)).text));

  server.registerTool("pair_device", {
    title: "Pair a device",
    description:
      "Runs 'sudo cinevia-server pairing' on the server and returns device and six-digit code (action=show; wait = wait up to 5 minutes), " +
      "'web-link' for a one-time browser link, or confirms a code (action=confirm, only after asking the user).",
    inputSchema: {
      host, user,
      action: z.enum(PAIR_ACTIONS).default("show"),
      code: z.string().max(12).optional().describe("Six-digit code for action=confirm"),
      language,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  }, async (a) => safe(a.language, () => pairDevice(ssh, { host: a.host, user: a.user }, a.action, a.code, a.language)));

  server.registerTool("status", {
    title: "Status / diagnosis",
    description: "Evaluates 'cinevia-server diagnose --json' and the health endpoint of the server API (v2, else v1) on the " +
      "machine: problems first, each with a next step. Read only, no secrets.",
    inputSchema: { host, user, port: z.number().int().min(1).max(65535).optional().describe(`Server port if not ${PORT}`), language },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => safe(a.language, async () => (await status(ssh, { host: a.host, user: a.user }, a.language, a.port)).text));

  server.registerTool("next_steps", {
    title: "Next steps",
    description: "After installing: get the app, check folders, connect the server MCP (config snippets for Claude, Codex and others).",
    inputSchema: { host: z.string().max(253).optional().describe("Host name for the snippets"), language },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => safe(a.language, async () => nextSteps(a.language, a.host)));

  server.registerTool("disc_guide", {
    title: "Backing up discs",
    description: "How to get DVD, Blu-ray, 4K UHD and HD DVD discs into Cinevia: which drive and software, the commands, how to name the " +
      "file, series, common problems; with links to the chapters of the guide. Use it for every question about discs.",
    inputSchema: { disc: z.enum(DISCS).default("overview").describe("Kind of disc; overview compares all four"), language },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => safe(a.language, async () => discGuide(a.language, a.disc)));

  server.registerTool("help", {
    title: "Search the help",
    description: "Answers questions about Cinevia from the shared help: files and names, library, playback, sound, subtitles, devices, profiles, away from home, " +
      "privacy, backup, updates, assistants, error messages. question searches; topic returns one topic or section; neither returns the list.",
    inputSchema: {
      question: z.string().min(2).max(500).optional().describe("The question, in English or German"),
      topic: z.string().max(60).optional().describe("Topic id from an earlier answer, or a section"), language,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => safe(a.language, async () => help(a.language, a.question, a.topic)));

  server.registerTool("logs", {
    title: "Read logs",
    description: "Last log lines of the Cinevia server, the converter or the updater on the machine (systemd or Docker). Read only; tokens and codes are blanked, " +
      "but film titles and addresses may be in it.",
    inputSchema: {
      host, user, service: z.enum(SERVICES).default("server"),
      lines: z.number().int().min(1).max(300).default(60).describe("Number of lines"), language,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => safe(a.language, () => logs(ssh, { host: a.host, user: a.user }, a.service, a.lines, a.language)));

  server.registerTool("maintain", {
    title: "Restart, change port, go back, uninstall",
    description: "restart = restart the service; change_port = other port, goes back by itself if the server does not answer; rollback = previous version; " +
      "uninstall = remove Cinevia, keep catalog and settings; uninstall_with_data = also delete catalog, progress and pairings. Films are never touched. " +
      "Without confirmed=true it only shows the command; run it only after the user saw and approved it.",
    inputSchema: {
      host, user, action: z.enum(MAINTAIN), port: z.number().int().min(1024).max(65535).optional().describe("New port for change_port"),
      confirmed: z.boolean().default(false).describe("The user approved the command shown"), language,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, async (a) => safe(a.language, () => maintain(ssh, { target: { host: a.host, user: a.user }, action: a.action, port: a.port, confirmed: a.confirmed }, a.language)));

  return server;
}
