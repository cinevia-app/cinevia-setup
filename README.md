<div align="center">

<a href="https://cinevia-app.github.io"><img src="docs/images/logo.png" width="112" height="112" alt="Cinevia logo"></a>

# cinevia-setup

**Set up Cinevia with your AI assistant.**<br>
A local MCP server that explains Cinevia, checks your machine, installs the server and pairs your devices,
asking before every step.

[![Licence: Apache-2.0](https://img.shields.io/github/license/cinevia-app/cinevia-setup?color=7d3cc8)](LICENSE)
[![Release](https://img.shields.io/github/v/release/cinevia-app/cinevia-setup?sort=semver&color=7d3cc8)](https://github.com/cinevia-app/cinevia-setup/releases)
[![CI](https://github.com/cinevia-app/cinevia-setup/actions/workflows/ci.yml/badge.svg)](https://github.com/cinevia-app/cinevia-setup/actions/workflows/ci.yml)
[![Platforms: macOS, Linux, Windows, Docker](https://img.shields.io/badge/platforms-macOS%20%C2%B7%20Linux%20%C2%B7%20Windows%20%C2%B7%20Docker-555)](#add-it)
[![MCP server: stdio](https://img.shields.io/badge/MCP-stdio%20server-7d3cc8)](server.json)
[![Glama MCP server](https://glama.ai/mcp/servers/cinevia-app/cinevia-setup/badges/score.svg)](https://glama.ai/mcp/servers/cinevia-app/cinevia-setup)

[Website](https://cinevia-app.github.io) ·
[Cinevia server](https://github.com/cinevia-app/cinevia) ·
[Apple apps](https://github.com/cinevia-app/cinevia-apple) ·
[Support](https://juergenkoller.software/en/cinevia/support/) ·
[Deutsch](README.de.md)

<img src="docs/images/social-preview.png" width="720" alt="cinevia-setup: add it to Claude Code, then ask your assistant to install Cinevia">

</div>

A small local MCP server that lets an AI assistant (Claude Desktop, Claude Code, Codex, Cursor and others) take you
from the first question "What is Cinevia?" to a paired TV. It runs on your computer (stdio), talks to the machine that
will run Cinevia via SSH, and to your home network via Bonjour.

The Cinevia server ships its own MCP - but only once it is installed. This one covers everything before that.

**New here?** [Quick start with your AI assistant](https://cinevia-app.github.io/en/quick-start/): what the assistant does, what you do, step by step.

## Add it

Easiest with Docker (image `ghcr.io/cinevia-app/cinevia-setup`, amd64 and arm64). Claude Code:

```sh
claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup:1.3.1
```

Claude Desktop (`claude_desktop_config.json`), Cursor, VS Code (`mcp.json`) and others (write out the path to your
`.ssh` folder, `~` is not expanded there):

```json
{
  "mcpServers": {
    "cinevia-setup": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "--network", "host", "-v", "/Users/you/.ssh:/home/node/.ssh:ro",
               "ghcr.io/cinevia-app/cinevia-setup:1.3.1"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.cinevia-setup]
command = "docker"
args = ["run", "-i", "--rm", "--network", "host", "-v", "/Users/you/.ssh:/home/node/.ssh:ro", "ghcr.io/cinevia-app/cinevia-setup:1.3.1"]
```

`-i` keeps stdin open (stdio), `-v ~/.ssh:...:ro` shares your SSH keys read-only, `--network host` is only needed
for the Bonjour search (`find_servers`).

Without Docker, with Node.js 20 or later and `ssh` (built into macOS and Linux; Windows: OpenSSH client under
"Optional features"): `npx -y github:cinevia-app/cinevia-setup` instead of `docker run ...`.

Then just ask: *"What is Cinevia and how do I set it up on my Raspberry Pi?"* Answers come in English, or in German
with `language: "de"`; assistants usually pick that up from your question.

## Tools

| Tool | What it does | changes anything? |
|---|---|---|
| `explain` | What Cinevia is, what you need (machine on the home network, films as files, app), steps, apps, watching away from home, privacy | no |
| `check_machine(host, user)` | via SSH: OS, architecture (64-bit?), memory, disk, systemd, an existing installation (also under its former name), port 8443; recommends a method | no |
| `install(host, user, film_folder, method)` | official methods from the [installation guide](https://github.com/cinevia-app/cinevia/blob/main/docs/installation.md): `script` (install.sh), `deb`, `docker` | only with `confirmed=true` and `dry_run=false` |
| `find_servers` | Bonjour/mDNS: Cinevia servers on the local network, also older versions | no |
| `pair_device(host, action)` | `sudo cinevia-server pairing` (code for the app), `web-link` (one-time browser link), `confirm` | `confirm` approves a device |
| `status(host)` | evaluates `cinevia-server diagnose --json` and the health endpoint of the server API, problems first, with the next step | no |
| `next_steps` | get the app, check folders, connect the server MCP (snippets for Claude, Codex and others) | no |
| `disc_guide` | how to get DVD, Blu-ray, 4K UHD and HD DVD discs into Cinevia: drive, software, commands, names, problems | no |
| `help(question or topic)` | answers from the shared Cinevia help: files, playback, sound, devices, profiles, away, privacy, errors | no |
| `logs(host, user, service)` | last log lines of server, converter or updater, tokens and codes blanked | no |
| `maintain(host, user, action)` | restart, change the port (goes back by itself on failure), previous version, uninstall with or without data | only with `confirmed=true` |

Every tool takes `language` (`en` default, `de`).

**Older versions.** Servers of version 1.0 have a German command line and API v1; the tools recognise that on the
machine and use the old names. Clients of cinevia-setup 1.0 may still call the former German tool names: they are
accepted as hidden aliases (not listed) and answer in German as before. All of this lives in
[`src/legacy-v1`](src/legacy-v1) and goes away with version 2.0.

## Environment variables

| Variable | Purpose |
|---|---|
| `CINEVIA_SETUP_SSH` | another ssh program (default: `ssh` from PATH) |
| `CINEVIA_SETUP_URL` | another source for install.sh and archives (default: latest release on GitHub), `method=script` only |

## Safety

- **Every action is confirmed.** Each result ends with a note telling the assistant to ask before the next step.
  Without `confirmed=true`, `install` only shows the command; the default is a dry run (install.sh dry run,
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
npm test                # Vitest, ssh and Bonjour faked
npm run language-check  # code and docs are English
npm run build           # dist/
npx @modelcontextprotocol/inspector node dist/index.js
```

Layout: `src/server.ts` (tool registration), `src/tools/*.ts` (one per tool), `src/ssh.ts` (system ssh,
validation, error texts), `src/locales` (texts: `en.ts` source, `de.ts` translation), `src/server-cli.ts` (names on
the Cinevia server), `src/legacy-v1` (compatibility with version 1.0). For agents: [AGENTS.md](AGENTS.md).

## Contributing

Issues and pull requests are welcome: please read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[security policy](https://github.com/cinevia-app/.github/blob/main/SECURITY.md) first. Questions about Cinevia
itself go to the [Discussions](https://github.com/cinevia-app/cinevia/discussions).

## License

Apache-2.0, see [LICENSE](LICENSE).

---

German / Deutsch: [README.de.md](README.de.md).
