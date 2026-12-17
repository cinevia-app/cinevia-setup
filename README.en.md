# cinevia-setup

Deutsch: [README.md](README.md)

A small local MCP server that lets an AI assistant (Claude Desktop, Claude Code, Codex, Cursor and others) take you
from the first question "What is Cinevia?" to a paired TV. It runs on your computer (stdio), talks to the machine that
will run Cinevia via SSH, and to your home network via Bonjour.

The Cinevia server ships its own MCP - but only once it is installed. This one covers everything before that.

## Add it

Easiest with Docker (image `ghcr.io/cinevia-app/cinevia-setup`, amd64 and arm64). Claude Code:

```sh
claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup:1.0.0
```

Claude Desktop (`claude_desktop_config.json`), Cursor, VS Code (`mcp.json`) and others (write out the path to your
`.ssh` folder, `~` is not expanded there):

```json
{
  "mcpServers": {
    "cinevia-setup": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "--network", "host", "-v", "/Users/you/.ssh:/home/node/.ssh:ro",
               "ghcr.io/cinevia-app/cinevia-setup:1.0.0"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.cinevia-setup]
command = "docker"
args = ["run", "-i", "--rm", "--network", "host", "-v", "/Users/you/.ssh:/home/node/.ssh:ro", "ghcr.io/cinevia-app/cinevia-setup:1.0.0"]
```

`-i` keeps stdin open (stdio), `-v ~/.ssh:...:ro` shares your SSH keys read-only, `--network host` is only needed
for the Bonjour search (`server_finden`).

Without Docker, with Node.js 20 or later and `ssh` (built into macOS and Linux; Windows: OpenSSH client under
"Optional features"): `npx -y github:cinevia-app/cinevia-setup` instead of `docker run ...`.

Then just ask: *"What is Cinevia and how do I set it up on my Raspberry Pi?"* Answers come in English with
`sprache: "en"`; assistants usually pick that up from your question.

## Tools

The tool names are German (they match the Cinevia server); descriptions are bilingual.

| Tool | What it does | changes anything? |
|---|---|---|
| `erklaeren` (explain) | What Cinevia is, what you need (machine on the home network, films as files, app), steps, privacy | no |
| `rechner_pruefen` (check machine) | via SSH: OS, architecture (64-bit?), memory, disk, systemd, old Cinevia/Filmhort install, port 8443; recommends a method | no |
| `installieren` (install) | official methods from the [installation guide](https://github.com/cinevia-app/cinevia/blob/main/docs/installation.en.md): `skript` (install.sh), `deb`, `docker` | only with `bestaetigt=true` and `trockenlauf=false` |
| `server_finden` (find servers) | Bonjour/mDNS: `_cinevia._tcp` and `_filmhort._tcp` on the local network | no |
| `koppeln_helfen` (pairing help) | `sudo cinevia-server kopplung` (code for the app), `web-link` (one-time browser link), `bestaetigen` (approve) | `bestaetigen` approves a device |
| `status` | evaluates `cinevia-server diagnose --json`, problems first, with the next step | no |
| `naechste_schritte` (next steps) | get the app, check folders, connect the server MCP (snippets for Claude, Codex and others) | no |

## Environment variables

| Variable | Purpose |
|---|---|
| `CINEVIA_SETUP_SSH` | another ssh program (default: `ssh` from PATH) |
| `CINEVIA_SETUP_URL` | another source for install.sh and archives (default: latest release on GitHub), `art=skript` only |

## Safety

- **Every action is confirmed.** Each result ends with a note telling the assistant to ask before the next step.
  Without `bestaetigt=true`, `installieren` only shows the command; the default is a dry run (`install.sh --probe`,
  `apt-get --simulate`, `docker compose config`).
- **Never passwords.** SSH runs with `BatchMode=yes` and your own keys (`~/.ssh`); without a key you get an error with
  instructions (`ssh-copy-id`). `sudo` only runs without a password prompt (`sudo -n`); if it needs one, the tool shows
  the command for you to type in your own terminal.
- **Validated input.** Host and user names without options or shell characters, folders absolute and safely quoted,
  pairing codes six digits only.
- **No telemetry**, nothing stored, no outbound connections except what the installation itself needs (it downloads
  from GitHub on the target machine).

## Development

```sh
npm install
npm test          # Vitest, ssh and Bonjour faked
npm run build     # dist/
npx @modelcontextprotocol/inspector node dist/index.js
```

Layout: `src/server.ts` (tool registration), `src/werkzeuge/*.ts` (one per tool), `src/ssh.ts` (system ssh,
validation, error texts). For agents: [AGENTS.md](AGENTS.md).

## License

Apache-2.0, see [LICENSE](LICENSE).
