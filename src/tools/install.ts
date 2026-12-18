import { type Runner, type Target, InputError, commandForUser, explainError, sq, sshTarget, sudoNeedsPassword, truncate, validateTarget } from "../ssh.js";
import { type Language, confirmFirst, tr } from "../i18n.js";
import { COMPOSE_URL, DOCS_INSTALL, PORT, RELEASE_API, releaseSource } from "../constants.js";
import { CURRENT } from "../server-cli.js";
import { LEGACY_V1 } from "../legacy-v1/index.js";

export const METHODS = ["script", "deb", "docker"] as const;
export type Method = (typeof METHODS)[number];

export interface InstallRequest {
  target: Target;
  method: Method;
  filmFolder?: string;
  dryRun: boolean;
  confirmed: boolean;
  port?: number;
}

export interface Plan {
  /** The command that runs on the target machine (one POSIX shell line). */
  command: string;
  /** Steps for the user to read. */
  steps: string[];
}

export function validateFolder(folder: string | undefined): string | undefined {
  if (folder === undefined || folder.trim() === "") return undefined;
  const s = folder.trim();
  if (!s.startsWith("/") || /[\0\n\r]/.test(s)) throw new InputError("error.badFolder", { folder: JSON.stringify(folder) });
  return s;
}

/** install.sh options for one set of names (current or 1.0). */
function installOptions(names: typeof CURRENT.install, a: { source: { base: string; custom: boolean }; folder?: string; port: number; dryRun: boolean }): string[] {
  const opt = [names.nonInteractive, names.pairingWait, "0"];
  if (a.source.custom) opt.push(names.url, sq(a.source.base));
  if (a.folder) opt.push(names.source, sq(a.folder));
  if (a.port !== PORT) opt.push(names.port, String(a.port));
  if (a.dryRun) opt.push(names.dryRun);
  return opt;
}

/**
 * The official methods from docs/installation.md of the server repository, as a command for the target machine.
 * Dry run: install.sh in dry-run mode, apt-get --simulate, docker compose config. Nothing is changed.
 */
export function plan(a: Omit<InstallRequest, "target" | "confirmed">, lang: Language = "en", env: NodeJS.ProcessEnv = process.env): Plan {
  const source = releaseSource(env);
  const installSh = `${source.base}/install.sh`;
  const folder = validateFolder(a.filmFolder);
  const port = a.port ?? PORT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new InputError("error.badPort", { port });
  switch (a.method) {
    case "script": {
      const args = { source, folder, port, dryRun: a.dryRun };
      const current = installOptions(CURRENT.install, args);
      const legacy = installOptions(LEGACY_V1.install, args);
      const sudo = a.dryRun ? "" : "sudo -n ";
      // install.sh of the release decides: the current options if it knows them, else those of 1.0.
      const pick = `if grep -q -e ${sq(CURRENT.install.nonInteractive)} "$t"; then set -- ${current.join(" ")}; else set -- ${legacy.join(" ")}; fi`;
      return {
        command: `t=$(mktemp) && curl -fsSL -o "$t" ${sq(installSh)} && ${pick} && ${sudo}bash "$t" "$@"; s=$?; rm -f "$t"; exit $s`,
        steps: [
          tr(lang, "install.script.download", { url: installSh }),
          tr(lang, a.dryRun ? "install.script.dryRun" : "install.script.run", { options: current.join(" ") }),
          tr(lang, "install.script.what"),
        ],
      };
    }
    case "deb": {
      if (source.custom) throw new InputError("error.customUrlScriptOnly");
      const fetch = `a=$(dpkg --print-architecture) && u=$(curl -fsSL ${RELEASE_API} | grep -o "https://[^\\"]*cinevia_[^\\"]*_$a\\.deb" | head -1) && ` +
        `[ -n "$u" ] || { echo "no Debian package for $a found" >&2; exit 1; }; d=$(mktemp -d) && curl -fsSL -o "$d/cinevia.deb" "$u"`;
      const apt = a.dryRun ? `apt-get install --simulate "$d/cinevia.deb"` : `sudo -n apt-get install -y "$d/cinevia.deb"`;
      return {
        command: `${fetch} && ${apt}; s=$?; rm -rf "$d"; exit $s`,
        steps: [
          tr(lang, "install.deb.download"),
          tr(lang, a.dryRun ? "install.deb.dryRun" : "install.deb.run"),
          tr(lang, "install.deb.what") + (folder ? " " + tr(lang, "install.deb.folder", { folder }) : ""),
        ],
      };
    }
    case "docker": {
      if (!folder) throw new InputError("error.dockerNeedsFolder");
      const legacyUrl = COMPOSE_URL.replace(CURRENT.compose.file, LEGACY_V1.compose.file);
      // The current compose file, or the one of 1.0 if the repository does not have it yet.
      const get = `mkdir -p "$HOME/cinevia" && cd "$HOME/cinevia" && { curl -fsSL -o compose.yml ${sq(COMPOSE_URL)} || curl -fsSL -o compose.yml ${sq(legacyUrl)}; }`;
      const vars = `${CURRENT.compose.filmsVariable}=${sq(folder)} ${LEGACY_V1.compose.filmsVariable}=${sq(folder)}`;
      const run = a.dryRun
        ? `${vars} docker compose -f compose.yml config --quiet && echo "compose.yml is valid (dry run)"`
        : `${vars} docker compose -f compose.yml up -d`;
      return {
        command: `${get} && ${run}`,
        steps: [
          tr(lang, "install.docker.download", { url: COMPOSE_URL }),
          a.dryRun ? tr(lang, "install.docker.dryRun") : `${CURRENT.compose.filmsVariable}=${folder} docker compose -f compose.yml up -d`,
          tr(lang, "install.docker.what"),
        ],
      };
    }
  }
}

export async function install(ssh: Runner, request: InstallRequest, lang: Language = "en"): Promise<string> {
  const target = validateTarget(request.target);
  const p = plan(request, lang);
  const userCommand = commandForUser(target, p.command);
  const head = [
    tr(lang, request.dryRun ? "install.headDryRun" : "install.head", { target: sshTarget(target), method: request.method }),
    "",
    ...p.steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    tr(lang, "install.commandOnTarget"),
    "```sh",
    p.command,
    "```",
  ];
  if (!request.confirmed) {
    return [...head, "", tr(lang, "install.notRunYet")].join("\n") + confirmFirst(lang, tr(lang, "install.nextApprove"));
  }
  const out = await ssh.run(target, p.command, { timeoutMs: request.dryRun ? 180_000 : 900_000 });
  const output = truncate([out.stdout, out.stderr].filter((s) => s.trim()).join("\n"));
  const parts = [...head, "", tr(lang, "install.ran", { code: out.code }), "```", output || tr(lang, "common.noOutput"), "```"];
  if (sudoNeedsPassword(out)) {
    parts.push("", tr(lang, "install.sudoPassword"), "```sh", userCommand, "```");
  } else if (out.code !== 0) {
    const reason = explainError(out, lang);
    if (reason) parts.push("", reason);
    parts.push("", tr(lang, "install.failed", { url: DOCS_INSTALL[lang] }));
  } else if (request.dryRun) {
    parts.push("", tr(lang, "install.dryRunOk"));
  } else {
    parts.push("", tr(lang, "install.done", { url: `https://${target.host}:${request.port ?? PORT}/web/` }));
  }
  const next = request.dryRun ? tr(lang, "install.nextReal") : tr(lang, "install.nextBrowser");
  return parts.join("\n") + confirmFirst(lang, next);
}
