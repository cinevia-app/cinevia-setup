import { type Runner, type Target, InputError, commandForUser, explainError, sshTarget, sudoNeedsPassword, truncate, validateTarget } from "../ssh.js";
import { type Language, confirmFirst, tr } from "../i18n.js";
import { PORT, RELEASES } from "../constants.js";

export const SERVICES = ["server", "converter", "update"] as const;
export type Service = (typeof SERVICES)[number];
export const MAINTAIN = ["restart", "change_port", "rollback", "uninstall", "uninstall_with_data"] as const;
export type Maintenance = (typeof MAINTAIN)[number];

/** Container of the image, whatever it is called; empty if Cinevia does not run in Docker. */
const CONTAINER = `docker ps -a --format '{{.Names}} {{.Image}}' 2>/dev/null | awk '/\\/cinevia-server/{print $1; exit}'`;

/** Removes what must not get into a chat: tokens, pairing codes and one-time links. */
export function withoutSecrets(s: string): string {
  return s.replace(/\bmh\d_[A-Za-z0-9_-]+/g, "mh1_***").replace(/(code["':= ]+)\d{6}\b/gi, "$1******").replace(/(#\/?(?:login|link|auth)[=/])[^\s"]+/gi, "$1***");
}

export function logsCommand(service: Service, lines: number): string {
  const unit = `cinevia-${service}`;
  const docker = service === "server" ? `c=$(${CONTAINER}); if [ -n "$c" ]; then docker logs --tail ${lines} "$c" 2>&1; el` : "";
  // Without rights journalctl shows nothing: then with sudo, if that works without a password
  return `${docker}if systemctl cat ${unit} >/dev/null 2>&1; then l=$(journalctl -u ${unit} -n ${lines} --no-pager -o short-iso 2>/dev/null); ` +
    `case "$l" in ""|*"No entries"*) sudo -n journalctl -u ${unit} -n ${lines} --no-pager -o short-iso;; *) printf '%s\\n' "$l";; esac; ` +
    `else echo "${unit}: not installed" >&2; exit 3; fi`;
}

export async function logs(ssh: Runner, target: Target, service: Service, lines: number, lang: Language = "en"): Promise<string> {
  const t = validateTarget(target), command = logsCommand(service, lines);
  const out = await ssh.run(t, command, { timeoutMs: 60_000 });
  const parts = [tr(lang, "logs.head", { target: sshTarget(t), service: `cinevia-${service}` })];
  if (sudoNeedsPassword(out)) parts.push(tr(lang, "logs.sudo"), "```sh", commandForUser(t, `sudo journalctl -u cinevia-${service} -n ${lines} --no-pager`), "```");
  else if (out.code === 3) parts.push(tr(lang, "logs.notInstalled"));
  else if (out.code !== 0) parts.push(explainError(out, lang) ?? withoutSecrets(truncate(out.stderr)));
  else parts.push("```", withoutSecrets(truncate(out.stdout, lines)) || tr(lang, "common.noOutput"), "```", tr(lang, "logs.private"));
  return parts.join("\n") + confirmFirst(lang);
}

export function maintainCommand(action: Maintenance, port?: number): string {
  const none = `else echo "Cinevia: no installation found" >&2; exit 3; fi`;
  const project = `p=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$c") && [ -n "$p" ]`;
  switch (action) {
    case "restart":
      return `c=$(${CONTAINER}); if [ -n "$c" ]; then docker restart "$c"; elif systemctl cat cinevia-server >/dev/null 2>&1; then ` +
        `sudo -n systemctl restart cinevia-server && sleep 3 && systemctl is-active cinevia-server; ${none}`;
    case "rollback":
      return `if [ -f /usr/local/share/cinevia/tools/update.sh ]; then sudo -n /usr/local/share/cinevia/tools/update.sh --rollback; ${none}`;
    case "change_port": {
      if (port === undefined || !Number.isInteger(port) || port < 1024 || port > 65535) throw new InputError("error.badPort", { port: String(port) });
      // Copy first; the new file only takes its place if it is valid JSON; if the service does not come up, the copy comes back
      const py = `import json,os,sys;p="/etc/cinevia/configuration.json";s=os.stat(p);d=json.load(open(p));d["port"]=int(sys.argv[1]);n=p+".new";` +
        `f=open(n,"w");json.dump(d,f,indent=2,ensure_ascii=False);f.write("\\n");f.close();os.chmod(n,s.st_mode&0o777);os.chown(n,s.st_uid,s.st_gid);os.replace(n,p)`;
      return `F=/etc/cinevia/configuration.json; if sudo -n test -f $F; then ` +
        `if ss -ltn | grep -q ':${port} '; then echo "port ${port} is in use" >&2; exit 4; fi; ` +
        `sudo -n cp -p $F $F.before-port && sudo -n python3 -c '${py}' ${port} && sudo -n systemctl restart cinevia-server && sleep 5 && ` +
        `if curl -ksf --max-time 10 https://localhost:${port}/api/v2/health >/dev/null; then echo "port ${port}: answers"; ` +
        `else sudo -n mv $F.before-port $F; sudo -n systemctl restart cinevia-server; echo "did not answer on ${port}, old port restored" >&2; exit 5; fi; ${none}`;
    }
    case "uninstall":
    case "uninstall_with_data": {
      const all = action === "uninstall_with_data";
      return `c=$(${CONTAINER}); if [ -n "$c" ]; then ${project} && docker compose -p "$p" down${all ? " -v" : ""}; ` +
        `elif dpkg -s cinevia >/dev/null 2>&1; then sudo -n apt-get ${all ? "purge" : "remove"} -y cinevia; ` +
        // The script is not kept on the machine: it comes from the checked archive of the latest release
        `elif [ -f /usr/local/bin/cinevia-server ]; then a=$(uname -m); [ "$a" = arm64 ] && a=aarch64; d=$(mktemp -d) && cd "$d" && ` +
        `curl -fsSLO ${RELEASES}/SHA256SUMS && n=$(grep -o "cinevia-[^ ]*linux-$a\\.tar\\.gz" SHA256SUMS | head -1) && [ -n "$n" ] && curl -fsSLO "${RELEASES}/$n" && ` +
        `sha256sum --ignore-missing -c SHA256SUMS && tar xzf "$n" && s=$(find . -name install-server.sh | head -1) && ` +
        `sudo -n bash "$s" --uninstall${all ? " --delete-data" : ""}; r=$?; cd /; rm -rf "$d"; exit $r; ${none}`;
    }
  }
}

/** Restart, port, back to the previous version, uninstall: shows the command first, runs it only with the user's approval. */
export async function maintain(ssh: Runner, a: { target: Target; action: Maintenance; port?: number; confirmed: boolean }, lang: Language = "en"): Promise<string> {
  const t = validateTarget(a.target), command = maintainCommand(a.action, a.port);
  const head = [tr(lang, `maintain.${a.action}`, { target: sshTarget(t), port: a.port ?? PORT }), "", tr(lang, "install.commandOnTarget"), "```sh", command, "```"];
  if (!a.confirmed) return [...head, "", tr(lang, "maintain.notRunYet")].join("\n") + confirmFirst(lang, tr(lang, "install.nextApprove"));
  const out = await ssh.run(t, command, { timeoutMs: 300_000 });
  const output = withoutSecrets(truncate([out.stdout, out.stderr].filter((s) => s.trim()).join("\n")));
  const parts = [...head, "", tr(lang, "install.ran", { code: out.code }), "```", output || tr(lang, "common.noOutput"), "```"];
  if (sudoNeedsPassword(out)) parts.push("", tr(lang, "maintain.sudo"), "```sh", commandForUser(t, command.replaceAll("sudo -n ", "sudo ")), "```");
  else if (out.code !== 0) parts.push("", explainError(out, lang) ?? tr(lang, "maintain.failed"));
  else parts.push("", tr(lang, `maintain.${a.action}.done`, { port: a.port ?? PORT, host: t.host }));
  return parts.join("\n") + confirmFirst(lang);
}
