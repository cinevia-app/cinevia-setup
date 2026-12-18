/**
 * English texts (source language). Keys are stable; src/locales/de.ts translates every key.
 * Placeholders: {name}, filled by tr() in src/i18n.ts.
 */
export const en = {
  "confirm.text": "Confirm first: ask the user before running the next step{next}. Never ask for or store passwords; the user types sudo passwords in their own terminal.",

  "common.noOutput": "(no output)",

  "error.generic": "Error: {message}",
  "error.badSetupUrl": "CINEVIA_SETUP_URL is invalid: {url}",
  "error.badHost": "Invalid host: {host}",
  "error.badUser": "Invalid user: {user}",
  "error.badFolder": "The film folder must be an absolute path: {folder}",
  "error.badPort": "Invalid port {port}",
  "error.customUrlScriptOnly": "With CINEVIA_SETUP_URL only method=script works.",
  "error.dockerNeedsFolder": "Docker needs the film folder (film_folder=/srv/films).",
  "error.badCode": "The code has six digits, e.g. 381204.",
  "error.sshKey": "SSH login refused: no matching key. Once in a terminal: ssh-copy-id <user>@<host> (the user types the password there).",
  "error.resolve": "Host name not found. Try the IP address (on the machine: hostname -I) or <name>.local.",
  "error.sshOff": "SSH is not enabled on the machine. Raspberry Pi: sudo raspi-config, Interface Options, SSH; otherwise: sudo apt install openssh-server.",
  "error.noAnswer": "The machine does not answer. Is it on and on the same network?",
  "error.hostKey": "The machine's host key changed (reinstalled?). Check, then: ssh-keygen -R <host>.",
  "error.sudoPassword": "sudo needs a password here. The user types it: run the command shown below in their own terminal.",
  "error.download404": "Download not found (404): Cinevia is not published at this address yet, or it changed. Set the environment variable CINEVIA_SETUP_URL for another source.",
  "error.noSsh": "ssh is not installed on this computer (Windows: OpenSSH client under Optional features).",

  "explain.overview": `# Cinevia in one sentence
Cinevia is your own film server at home: a small machine on your home network (e.g. a Raspberry Pi) serves your films
as files, and the Cinevia app on Apple TV, iPhone, iPad or Mac plays them - no cloud, no account with a provider. The
server builds a catalogue with artwork and descriptions, remembers where you stopped and converts audio and DVDs for
the TV when needed.`,
  "explain.requirements": `# What you need
1. **A machine on your home network** that stays on: Raspberry Pi 4 or 5 with a **64-bit** OS, or any machine with
   Debian, Ubuntu or Raspberry Pi OS (arm64 or amd64), systemd, about 200 MB free. Without systemd (e.g. a NAS): Docker.
2. **Your films as files** (.mkv, .mp4, .m2ts, .iso/.img, DVD and Blu-ray folders) on a disk at the machine or on the
   network.
3. **The Cinevia app** on Apple TV, iPhone, iPad or Mac.
4. **SSH access** from this computer to the server machine with a key (once: ssh-copy-id user@host), so this assistant
   can check and install. You always type passwords yourself.`,
  "explain.steps": `# Steps
1. **check_machine** - is the machine suitable? (OS, 64-bit, memory, disk, systemd, old installation, port 8443)
2. **install** - first as a dry run, then for real after your OK (install.sh, Debian package or Docker).
3. Open **https://<host>.local:8443/web/** in a browser: create the login, choose the film folders.
4. **find_servers** - finds the server on the network (Bonjour), the way the app does.
5. **pair_device** - open the app, pick the server, "Pair"; the tool fetches the six-digit code from the server.
6. **status** - server diagnosis with an assessment and the next step.
7. **next_steps** - get the app, check folders, add the server MCP to your assistant.`,
  "explain.privacy": `# Privacy
This tool runs on your computer, sends no telemetry and stores nothing. It only talks to the machine you name via SSH
and to your own network via Bonjour. The server downloads the program from GitHub; your films stay with you. Passwords
are never asked for or stored.`,
  "explain.guide": "Guide: {url}",
  "explain.next": "e.g. ask for host and user for check_machine",

  "find.failed": "Bonjour browse failed: {error}",
  "find.none": "No Cinevia server found on the local network (searched {seconds} s for {services}).\n" +
    "Possible reasons: server not running (check status), different network/Wi-Fi, Docker without network_mode: host, firewall blocks mDNS (UDP 5353). " +
    "The address always works directly: https://<host>:{port}/web/",
  "find.found": "{count} server(s) found:",
  "find.legacyOnly": "A server only announces itself as {legacyName}: old version, update with install (one-time manual migration).",
  "find.next": "e.g. status or pair_device for this host",

  "install.script.download": "Download install.sh: {url}",
  "install.script.dryRun": "Dry run: install.sh {options}",
  "install.script.run": "Run with sudo: install.sh {options}",
  "install.script.what": "install.sh checks the system, downloads the archive, verifies it against SHA256SUMS and sets up the cinevia-server service. An install.sh of version 1.0 gets the same options under their former names.",
  "install.deb.download": "Find the architecture (dpkg --print-architecture), download the matching cinevia_<version>_<arch>.deb of the latest release",
  "install.deb.dryRun": "apt-get install --simulate (only shows what would happen)",
  "install.deb.run": "sudo apt-get install -y ./cinevia_<version>_<arch>.deb",
  "install.deb.what": "The package asks nothing and mounts no disks; you choose the film folders afterwards in the browser.",
  "install.deb.folder": "(Choose {folder} there.)",
  "install.docker.download": "Create the folder ~/cinevia and download the compose file as compose.yml: {url}",
  "install.docker.dryRun": "docker compose config (only checks)",
  "install.docker.what": "Image ghcr.io/cinevia-app/cinevia-server, films read only. Bonjour only with network_mode: host; otherwise enter the address in the app.",
  "install.head": "Installing Cinevia on {target}, method: {method}",
  "install.headDryRun": "Installing Cinevia on {target}, method: {method} (dry run)",
  "install.commandOnTarget": "Command on the target machine:",
  "install.notRunYet": "Nothing executed yet. Show the command to the user; only after their OK call again with confirmed=true (dry run first).",
  "install.nextApprove": "approval of the command shown",
  "install.ran": "Executed, exit code {code}:",
  "install.sudoPassword": "sudo needs a password, which this assistant neither knows nor asks for. The user runs the installation in their own terminal:",
  "install.failed": "Did not succeed. Help: the troubleshooting section of {url}",
  "install.dryRunOk": "Dry run succeeded, nothing changed. For the real installation call again with dry_run=false and confirmed=true.",
  "install.done": "Installed. Next: open {url} in a browser (accept the certificate warning once), create the login, choose folders; then pair_device.",
  "install.nextReal": "real installation",
  "install.nextBrowser": "browser setup, then pair_device",

  "pair.ran": "Ran on {target}:",
  "pair.sudoPassword": "sudo needs a password. The user runs in their own terminal:",
  "pair.orBrowser": "Or without a terminal in the browser (page Pairing): {url}",
  "pair.notInstalled": "cinevia-server is not installed on this machine (or an old {legacyName} version without pairing). Install first.",
  "pair.link": "One-time link (15 minutes, once): {url}",
  "pair.linkWarning": "The link signs the browser in with full rights; open it yourself, do not share it.",
  "pair.waiting": "Waiting devices:",
  "pair.code": "code {code}",
  "pair.deviceId": "identifier {id}",
  "pair.howTo": "Enter the code on the device, or (after asking) confirm with action=confirm. Unknown device: do nothing, it expires after 5 minutes.",
  "pair.noneWaiting": "No device waiting. In the app pick the server and tap \"Pair\", then action=wait.",
  "pair.alsoBrowser": "Also in the browser (page Pairing): {url}",
  "pair.next": "approve a device only if the user knows it",

  "check.notLinux": "Not Linux: Cinevia as a service runs on Linux; otherwise Docker.",
  "check.otherDistro": "Not Debian/Ubuntu/Raspberry Pi OS; usually still works (needs systemd).",
  "check.arch64": "{arch} (64-bit)",
  "check.arch32": "{arch}: 32-bit OS. Reinstall Raspberry Pi OS 64-bit.",
  "check.archUnsupported": "{arch} is not supported (arm64 and amd64 only).",
  "check.memory": "{mb} MB RAM",
  "check.memoryLow": "{mb} MB RAM (tight; 1 GB or more recommended)",
  "check.disk": "{path}: {mb} MB free",
  "check.diskLow": "{path}: {mb} MB free (at least 200 MB)",
  "check.noSystemd": "systemd is not running: no service install, Docker works.",
  "check.systemdOld": "systemd {version} is old (tested from 248).",
  "check.systemd": "systemd {version}",
  "check.installed": "Cinevia is already installed (service: {service}). Installing again updates it; otherwise use status or pair_device.",
  "check.legacyInstalled": "Old installation named {legacyName} found. install.sh or the .deb migrate it once; logins and pairings are kept.",
  "check.notInstalled": "Cinevia is not installed yet.",
  "check.portOwn": "Port {port} in use (by the running server).",
  "check.portBusy": "Port {port} is in use; install with another port (port=...).",
  "check.portFree": "Port {port} free.",
  "check.noCurl": "curl is missing (sudo apt install curl).",
  "check.noFfmpeg": "ffmpeg missing: no converter (TV audio, DVDs). Later: sudo apt install ffmpeg.",
  "check.sudoOk": "sudo without password: this assistant can install.",
  "check.sudoPassword": "sudo needs a password: you then run the install command yourself (the tool shows it).",
  "check.disks": "Mounted disks: {disks}",
  "check.noConnection": "No connection to {target}: {reason}",
  "check.recommendScript": "Recommendation: install with method=script (install.sh), dry run first.",
  "check.recommendDocker": "Recommendation: install with method=docker (no systemd).",
  "check.unsuitable": "This machine is not suitable as is. Fix the problems above.",
  "check.head": "Checked {target} (read only, nothing changed):",
  "check.next": "agree on install method and film folder with the user",

  "status.allFine": "All fine.",
  "status.counts": "{problems} problem(s), {hints} hint(s).",
  "status.warnings": "Recent log warnings:",
  "status.report": "Bug report for {issues}: on the server run {command} (read it before posting).",
  "status.health": "API {api}: status {status}, version {version}, running for {uptime}.",
  "status.setupOpen": "Setup not finished: open the web interface and create the login.",
  "status.reasons": "Restricted because of: {reasons}.",
  "status.apiV1": "The server still speaks the old API v1: an update (install) is recommended.",
  "status.onlyApi": "No cinevia-server command on {target} (Docker?), but the server API answers:",
  "status.nextPair": "pair_device or next_steps",
  "status.notInstalled": "cinevia-server is not installed on {target}. Run check_machine, then install.",
  "status.noDiagnosis": "No diagnosis from {target}: {reason}",
  "status.head": "Diagnosis of {target} (read only):",
  "status.next": "carry out the first next step only after approval",

  "next.hostPlaceholder": "<host>.local",
  "next.body": `# Next steps

## 1. Get the app
Cinevia for Apple TV, iPhone, iPad and Mac: {appStore} (placeholder until the app is listed).
Open the app, pick the server (it appears by itself on the same network), tap "Pair"; pair_device or the page
Pairing at {web} shows the code.

## 2. Check folders
In the browser {web} (admin, sources): are all film folders listed and readable? The diagnosis (status) names
folders the service cannot read. The catalogue fills in the background.

## 3. Add the server MCP
After installation the server has its own MCP (diagnosis, bug report, control). Create a token in the browser under
admin, tokens (rights read and manage), or on the server:
\`\`\`sh
{tokenCommand}
\`\`\`
Server version 1.0:
\`\`\`sh
{legacyTokenCommand}
\`\`\`
Then add it (insert the token; do not keep it in files others can read):`,
  "next.certificate": "Note: the server uses a self-generated certificate. If the client rejects it, trust the certificate once (export from the browser) or set NODE_EXTRA_CA_CERTS for Node.",
  "next.next": "which assistant the user wants to connect",
};
