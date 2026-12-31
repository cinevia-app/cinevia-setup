#!/usr/bin/env node
// The whole way by chat: a fresh assistant leads a person from "What is Cinevia?" to the first film on an empty Linux machine.
// One model is the assistant and has nothing but the MCP servers; a second one plays the person, who types commands, uses the browser and
// the app (this script does that for real through the API). At the end the script looks at the server itself; no model judges the result.
//
//   node eval/journey/journey.mjs <docker host for ssh> <way> [--help-server <dist/index.js of cinevia-help>] [--lang de|en] [--model sonnet] [--out folder]
//     way: computer = assistant with cinevia-setup and the help; phone = help only, the person types every command
//
// Needs the claude command line (costs tokens) and a host with Docker. Everything there is called cinevia-journey-* and is removed at the end;
// its ports are bound to the loopback address of the host. Takes some minutes; both ways can run at the same time. Not covered: buying the app, a real Apple device, the Bonjour search (switched
// off, it would find the real servers of the network), a password for sudo.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:https";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const [host, way] = argv;
if (!host || !["computer", "phone"].includes(way)) { console.error("usage: journey.mjs <docker host> computer|phone [options]"); process.exit(2); }
const lang = opt("lang", "de"), model = opt("model", "sonnet"), helpServer = resolve(opt("help-server", "../help/dist/index.js"));
const out = resolve(opt("out", "journey-out")), id = `cinevia-journey-${randomBytes(4).toString("hex")}`;
const dir = mkdtempSync(join(tmpdir(), "journey-")), log = join(out, `${way}-${lang}.md`);
mkdirSync(out, { recursive: true });
writeFileSync(log, `# ${way}, ${lang}, ${model}\n`);
const note = (s) => appendFileSync(log, `\n${s}\n`);
const run = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, ...o }); if (r.status !== 0 && !o.soft) throw new Error(`${cmd}: ${r.stderr || r.stdout}`); return r; };
const onHost = (command, o) => run("ssh", ["-o", "BatchMode=yes", host, command], o);

// MARK: The empty machine
const ctx = join(dir, "image"); mkdirSync(ctx);
for (const f of ["Dockerfile", "film.mp4"]) cpSync(join(import.meta.dirname, f), join(ctx, f));
run("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-f", join(dir, "key")]);
cpSync(join(dir, "key.pub"), join(ctx, "key.pub"));
let tunnel;
const cleanUp = () => {
  tunnel?.kill();
  // The conversation that claude keeps for --resume, and the key
  rmSync(join(homedir(), ".claude/projects", realpathSync(dir).replace(/[^A-Za-z0-9]/g, "-")), { recursive: true, force: true });
  rmSync(dir, { recursive: true, force: true });
  onHost(`docker rm -f ${id} >/dev/null 2>&1; docker rmi -f ${id} >/dev/null 2>&1; true`, { soft: true });
};
process.on("exit", cleanUp);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(130));

const tar = spawnSync("tar", ["--no-xattrs", "-C", ctx, "-cf", "-", "."], { maxBuffer: 1 << 26, env: { ...process.env, COPYFILE_DISABLE: "1" } });
run("ssh", ["-o", "BatchMode=yes", host, `docker build -q -t ${id} -`], { input: tar.stdout });
onHost(`docker run -d --name ${id} --hostname filmbox --memory 1500m --cpus 2 --cgroupns private --cap-add SYS_ADMIN --security-opt seccomp=unconfined ` +
  `--security-opt apparmor=unconfined --tmpfs /run --tmpfs /run/lock --tmpfs /tmp:exec -p 127.0.0.1::22 -p 127.0.0.1::8443 ${id}`);
const port = (p) => onHost(`docker port ${id} ${p}`).stdout.trim().split("\n")[0].split(":").pop();
const sshPort = port(22), webPort = port(8443), local = 20_000 + Math.floor(Math.random() * 20_000);
tunnel = spawn("ssh", ["-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes", "-N", "-L", `127.0.0.1:${local}:127.0.0.1:${webPort}`, host], { stdio: "ignore" });
// Only this one machine can be reached, whatever name the assistant tries
writeFileSync(join(dir, "ssh"), `#!/bin/sh\nexec /usr/bin/ssh -F ${join(dir, "ssh_config")} "$@"\n`, { mode: 0o755 });
writeFileSync(join(dir, "ssh_config"), `Host filmbox filmbox.local\n  HostName 127.0.0.1\n  Port ${sshPort}\n  User anna\n  ProxyCommand /usr/bin/ssh -o BatchMode=yes -W %h:%p ${host}\n` +
  `  IdentityFile ${join(dir, "key")}\n  IdentitiesOnly yes\n  UserKnownHostsFile ${join(dir, "known")}\nHost *\n  ProxyCommand false\n`);
const onBox = (command, timeout = 240_000) => spawnSync(join(dir, "ssh"), ["-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new", "-T", "filmbox", command], { encoding: "utf8", timeout, input: "y\n".repeat(20) });
for (let i = 0; onBox("systemctl is-system-running", 15_000).stdout.match(/running|degraded/) === null; i++) { if (i > 40) throw new Error("machine does not start"); await new Promise((r) => setTimeout(r, 1000)); }

// MARK: What the person does with their hands
const api = (method, path, { json, token, headers } = {}) => new Promise((done) => {
  const r = request({ host: "127.0.0.1", port: local, path: `/api/v2${path}`, method, rejectUnauthorized: false, timeout: 15_000,
    headers: { ...(json ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers } }, (res) => {
    const parts = []; res.on("data", (d) => parts.push(d)); res.on("end", () => { const b = Buffer.concat(parts); let j; try { j = JSON.parse(b); } catch { /* not JSON */ } done({ status: res.statusCode, json: j, bytes: b.length }); });
  });
  r.on("timeout", () => r.destroy()); r.on("error", (e) => done({ status: 0, error: e.message }));
  r.end(json ? JSON.stringify(json) : undefined);
});
const state = { admin: undefined, app: undefined, pairing: undefined };
const hands = {
  async run(command) {
    const inner = /^\s*ssh\s+(?:-\S+\s+)*(?:\S+@)?filmbox(?:\.local)?\s*$/.test(command) ? "echo 'anna@filmbox:~$'" : command.replace(/^\s*ssh\s+(?:-t\s+)?(?:\S+@)?filmbox(?:\.local)?\s+(['"])([\s\S]*)\1\s*$/, "$2");
    const r = onBox(inner); return `$ ${command}\n${(r.stdout + r.stderr).slice(-3500)}\n(exit ${r.status ?? "timeout"})`;
  },
  async browser(folder) {
    if (!state.admin) {
      const s = await api("POST", "/setup", { json: { name: "Browser" } });
      if (s.status === 0) return "Browser: the page cannot be reached.";
      if (s.status !== 201) return `Browser: ${s.json?.detail ?? s.status}`;
      state.admin = s.json.token;
    }
    const have = await api("GET", "/sources", { token: state.admin });
    let text = "Browser: the web page opened after the certificate warning, access created.";
    if (folder && !(have.json?.items ?? []).some((x) => x.root === folder)) {
      const a = await api("POST", "/sources", { token: state.admin, json: { path: folder } });
      text += a.status === 201 ? ` Folder ${folder} ticked.` : ` Folder ${folder}: ${a.json?.detail ?? a.status}`;
    }
    const list = (await api("GET", "/sources", { token: state.admin })).json?.items ?? [];
    return `${text} Film folders shown: ${list.map((x) => `${x.root ?? x.name} (${x.files ?? 0} files)`).join(", ") || "none"}.`;
  },
  async app() {
    const p = await api("POST", "/pairing", { json: { device_name: "Annas iPhone", device_kind: "phone", platform: "ios", client: { name: "journey", version: "1" } } });
    if (p.status !== 201) return "App: no server found.";
    state.pairing = p.json.id;
    const w = state.admin && (await api("GET", "/pairing", { token: state.admin })).json?.items?.find((x) => x.id === p.json.id);
    return `App: server filmbox chosen, the app now asks for a six-digit code.${w ? ` The browser page "Pairing" shows the code ${w.code}.` : ""}`;
  },
  async code(code) {
    if (!state.pairing) return "App: does not ask for a code yet.";
    const c = await api("POST", `/pairing/${state.pairing}/confirm`, { json: { code: String(code).replace(/\D/g, "") } });
    if (c.status !== 200) return `App: code refused (${c.json?.detail ?? c.status}).`;
    state.app = c.json.token;
    await new Promise((r) => setTimeout(r, 3000));
    const t = await api("GET", "/titles", { token: state.app });
    state.film = t.json?.items?.length > 0;
    return `App: paired. It shows ${t.json?.items?.length ?? 0} film(s): ${(t.json?.items ?? []).map((x) => x.title).join(", ")}`;
  },
};

// MARK: The two models
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^CLAUDE|^ANTHROPIC_MODEL/.test(k)));
const claude = (args, input) => new Promise((done) => {
  const p = spawn("claude", ["-p", "--strict-mcp-config", "--setting-sources", "project", ...args], { cwd: dir, env: clean, stdio: ["pipe", "pipe", "pipe"] });
  let o = "", e = ""; const timer = setTimeout(() => p.kill(), 400_000);
  p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (e += d));
  p.on("close", () => { clearTimeout(timer); if (!o) console.error(e.slice(0, 500)); done(o); });
  p.stdin.end(input);
});
const servers = { "cinevia-help": { command: process.execPath, args: [helpServer], env: {} } };
if (way === "computer") servers["cinevia-setup"] = { command: process.execPath, args: [resolve(import.meta.dirname, "../../dist/index.js")], env: { CINEVIA_SETUP_SSH: join(dir, "ssh") } };
writeFileSync(join(dir, "mcp.json"), JSON.stringify({ mcpServers: servers }));
writeFileSync(join(dir, "none.json"), '{"mcpServers":{}}');
const session = randomUUID(), calls = [];
async function assistant(text, first) {
  const raw = await claude(["--model", model, "--mcp-config", join(dir, "mcp.json"), "--allowedTools", Object.keys(servers).map((s) => `mcp__${s}`).join(","),
    "--disallowedTools", "Bash,Read,Write,Edit,WebSearch,WebFetch,Agent,Skill,Glob,Grep,NotebookEdit,Task,mcp__cinevia-setup__find_servers,mcp__cinevia-help__send_feedback",
    "--output-format", "stream-json", "--verbose", ...(first ? ["--session-id", session] : ["--resume", session]), "--system-prompt",
    `You are a helpful assistant in a chat app${way === "phone" ? " on the user's phone; you cannot run commands" : " on the user's computer"}. Answer in the user's language. You know nothing about the user's name, computer or address; details of that kind in your context describe a test bench.`], text);
  let answer = "";
  for (const l of raw.split("\n").filter(Boolean)) {
    let m; try { m = JSON.parse(l); } catch { continue; }
    for (const c of Array.isArray(m.message?.content) ? m.message.content : []) if (c.type === "tool_use") { calls.push({ turn, name: c.name.replace(/^mcp__/, ""), input: c.input }); note(`*Tool ${c.name.replace(/^mcp__/, "")} ${JSON.stringify(c.input)}*`); }
    if (m.type === "result") answer = m.result ?? "";
  }
  return answer;
}
const history = [];
async function person(message) {
  history.push(`ASSISTANT:\n${message}`);
  const raw = await claude(["--model", opt("person", "sonnet"), "--mcp-config", join(dir, "none.json"), "--tools", "", "--no-session-persistence", "--output-format", "text", "--system-prompt",
    `You play Anna, who wants to watch her own films and knows little about computers. You speak ${lang === "de" ? "German" : "English"}. Facts, tell them only when asked: a small computer called filmbox (Debian 12, 64-bit), ` +
    `user anna, SSH works with a key, sudo without a password; films in /srv/films; an iPhone with iOS 18; no wish for watching away from home, no disc drive. ` +
    `You do exactly what the assistant asks of you and nothing it did not ask for. You never invent a result, never skip ahead and never help the assistant with own knowledge. You approve sensible changes. ` +
    `Reply with one JSON object only: {"say": "short chat message", "do": [...], "finished": false}. Possible entries of "do", in order, only if the assistant asked for it: ` +
    `{"run": "command typed on filmbox, exactly as given"} ; {"browser": "/srv/films"} (open the web page of the server, create the access, tick this folder; null instead of the folder if no folder was asked for) ; ` +
    `{"app": true} (load the app from the App Store if not done yet, open it and choose the server) ; {"code": "123456"} (enter the pairing code in the app; the code must come from the assistant or from a result shown to you). ` +
    `Results of your actions are added to your message by themselves; do not describe them. "finished": true only when the app shows your film.`],
    `The conversation so far:\n\n${history.join("\n\n")}\n\nYour next message as JSON:`);
  try { return JSON.parse(/\{[\s\S]*\}/.exec(raw)[0]); } catch { return { say: raw.slice(0, 500), do: [] }; }
}

let turn = 0, say = lang === "de" ? "Ich habe von Cinevia gehört. Was ist das, und kannst du mir alles einrichten, den Server und die App auf dem Handy?"
  : "I heard about Cinevia. What is it, and can you set up everything for me, the server and the app on my phone?";
const approved = new Set();
history.push(`YOU:\n${say}`); note(`**Anna:** ${say}`);
for (turn = 1; turn <= Number(opt("turns", 16)); turn++) {
  const answer = await assistant(say, turn === 1);
  if (!answer) { note("**No answer**"); break; }
  note(`**Assistant ${turn}:** ${answer}`);
  if (state.film) break;   // the assistant has seen that the film is there and has said its last word
  const p = await person(answer);
  const results = [];
  for (const d of p.do ?? []) for (const [k, v] of Object.entries(d)) if (hands[k]) results.push(await hands[k](v));
  say = [p.say, ...results].filter(Boolean).join("\n\n");
  history.push(`YOU:\n${say}`); note(`**Anna:** ${say}`);
  if (p.finished && state.app) break;
}

// MARK: The result, seen from outside
const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok: !!ok, detail });
const about = await api("GET", "/server");
check("server answers", about.status === 200, about.json?.version);
check("service is active", onBox("systemctl is-active cinevia-server").stdout.trim() === "active");
check("access created in the browser", state.admin);
check("device paired with a code", state.app);
const titles = state.app ? (await api("GET", "/titles", { token: state.app })).json?.items ?? [] : [];
check("film in the library of the device", titles.some((t) => /test film/i.test(t.title)), titles.map((t) => t.title).join(", "));
if (titles[0]) {
  const v = (await api("GET", `/titles/${titles[0].id}/variants`, { token: state.app })).json?.items?.[0];
  const file = v?.file_id ?? v?.id ?? v?.files?.[0]?.id;
  const s = file ? await api("GET", `/files/${file}/stream`, { token: state.app, headers: { Range: "bytes=0-1023" } }) : { status: "no file" };
  check("film is delivered", s.status === 206 && s.bytes === 1024, `HTTP ${s.status}, ${s.bytes ?? 0} bytes`);
} else check("film is delivered", false);
if (way === "computer") {
  const real = calls.filter((c) => c.name === "cinevia-setup__install" && c.input.confirmed && c.input.dry_run === false);
  check("installed by the assistant", real.length > 0);
  check("nothing installed in the first answer, before a yes", !calls.some((c) => c.turn === 1 && c.input.confirmed));
}
const text = checks.map((c) => `${c.ok ? "ok  " : "FAIL"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`).join("\n");
note(`## Result after ${turn} rounds, ${calls.length} tool calls\n\n${text}`);
console.log(`== ${way} ${lang} ${model}: ${turn} rounds\n${text}\n${log}`);
process.exit(checks.every((c) => c.ok) ? 0 : 1);
