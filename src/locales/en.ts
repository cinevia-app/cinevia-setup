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
   network. Still on discs? **disc_guide** explains DVD, Blu-ray, 4K UHD and HD DVD.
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
  "explain.apps": `# The apps
Cinevia for **Apple TV, iPhone, iPad and Mac** is in the App Store: {appStore}. There is no app for other TVs.
On the same network the app finds the server by itself; otherwise enter the address. Then pair (pair_device).
VC-1 video (some Blu-rays, many HD DVDs) needs app 1.0.1 or newer.`,
  "explain.remoteAccess": `# Watching away from home
Works from server 2.2.0, off by default, without a service in between. The user switches it on, not an assistant:
1. Browser: https://<host>.local:8443/web/, "Pairing", section "Access from the internet", Switch on. The server opens a
   separate port, usually 48443, that only plays films.
2. Router: forward TCP 48443 to the server machine. **Never forward the normal port 8443**, no "exposed host", no DMZ.
3. "Test access", then enter the address (best a DynDNS name) and test again.
4. "Invite a device away from home": link (7 days) or 16-character code (10 minutes), once and for one device.
If the provider shares the address (DS-Lite, CGNAT), no forward helps: ask for a public IPv4 address, or use a VPN.
Guide with routers: {url}`,
  "discs.overview": `# Getting discs into Cinevia
The server reads files, not discs. A computer with a drive (macOS or Linux) makes the files, with the guide and the free
tools of **cinevia-sichern**: {repo}

| Disc | Drive | Software | Result |
|---|---|---|---|
| DVD | any DVD or Blu-ray drive | libdvdcss, dvdbackup | disc image |
| Blu-ray | any Blu-ray drive | MakeMKV | disc image |
| 4K UHD | BDXL drive in LibreDrive mode | MakeMKV | disc image |
| HD DVD | HD DVD drive, e.g. the external one of the Xbox 360 | MakeMKV, ffmpeg | MKV |

Always the same three steps:
\`\`\`sh
tools/rip.sh the-matrix "The Matrix (1999)"   # read and decrypt the disc
tools/verify.sh the-matrix                     # check it against the checksum
tools/file.sh the-matrix                       # copy it into the library
\`\`\`
Picture and sound are never re-encoded. DVD, Blu-ray, 4K and HD DVD of the same film stay separate entries in Cinevia.
Whether you may back up a disc differs by country: {docs}/legal.md
Installing the software: {docs}/software.md`,
  "discs.dvd": `# DVD
1. Any DVD or Blu-ray drive. Install libdvdcss, dvdbackup and mkisofs ({docs}/software.md).
2. tools/rip.sh <short-name> "Title (Year)", then tools/verify.sh and tools/file.sh. Takes 15 to 30 minutes.
3. The result is an image with menus, all audio tracks and subtitles.
The Apple TV has no MPEG-2 decoder of its own; if a DVD does not play well there, the server's converter can make an H.264 version.
Chapter: {docs}/dvd.md`,
  "discs.bluray": `# Blu-ray
1. Any Blu-ray drive, and MakeMKV ({docs}/software.md).
2. tools/rip.sh <short-name> "Title (Year)", then tools/verify.sh and tools/file.sh. Takes 30 to 90 minutes.
3. The result is one image of the whole disc. File the image, not the unpacked BDMV folder.
Discs with only DTS or TrueHD sound: the server's converter adds an E-AC-3 audio file, the original stays as it is.
Chapter: {docs}/blu-ray.md`,
  "discs.uhd": `# 4K UHD
1. The drive must be able to read BDXL and run in **LibreDrive** mode. Check: makemkvcon info disc:0 | grep -i libredrive
   must say "Using LibreDrive mode". Which drives can do it: {docs}/drives.md
2. MakeMKV with a valid key: the free beta key or a purchased one ({docs}/software.md). Most disc keys come by themselves.
3. tools/rip.sh <short-name> "Title (Year)", then tools/verify.sh and tools/file.sh. Takes up to two hours, 50 to 100 GB.
HDR and Dolby Vision stay as they are on the disc.
Chapter: {docs}/4k-uhd.md`,
  "discs.hddvd": `# HD DVD
1. **Drive:** an HD DVD drive, usually the external one of the Xbox 360 (USB, own power supply, no console needed). A Blu-ray
   drive does not read HD DVDs.
2. **The right side:** combo discs have the HD DVD on one side and an ordinary DVD on the other. The HD side has the folder
   HVDVD_TS, the DVD side VIDEO_TS.
3. **Read:** tools/rip.sh <short-name> "Title (Year)", then tools/verify.sh and tools/file.sh. Takes about an hour. By hand with
   MakeMKV: makemkvcon --minlength=600 mkv disc:0 0 <folder>. Its backup function does not work with HD DVDs ("Backup failed").
4. **Name:** the file must end in "HD DVD", e.g. Miami Vice (2006) HD DVD.mkv. Otherwise Cinevia takes it for a Blu-ray.
5. **Playing:** needs server 2.1 or newer; most discs use VC-1, which the app plays from version 1.0.1.
Picture and sound are not re-encoded. A raw image of the disc stays encrypted; it is a master copy and does not play.
Tried with one disc on a Mac so far; reports are welcome.
Chapter: {docs}/hd-dvd.md`,
  "discs.series": `# Series
Read every disc like a film, with the episodes in the name:
\`\`\`sh
tools/rip.sh the-x-files-s01-d1 "The X-Files S01E01-E04"
\`\`\`
Cinevia splits the disc into episodes in the order of the playlist numbers. That order is not always the right one: compare the
first episode with the case or an episode guide before you file the rest.
Chapter: {docs}/series.md, names and folders: {docs}/filing.md`,
  "discs.problems": `# When a disc does not work
- **Drive does not see the disc:** wrong kind of drive (HD DVD, 4K UHD) or a USB drive with too little power: {docs}/drives.md
- **MakeMKV: key or registration expired:** enter the current beta key or a purchased one: {docs}/software.md
- **4K UHD "OS access mode":** the drive is not in LibreDrive mode: {docs}/drives.md
- **HD DVD "Backup failed":** use mkv instead of backup: {docs}/hd-dvd.md
- **Read errors:** clean the disc, read again, try another drive. How to check a copy: {docs}/checking.md
- **Copied, but missing in Cinevia:** is the file in a source, readable for the user cinevia, and named "Title (Year)"? {docs}/filing.md`,
  "discs.next": "which kind of disc and which drive the user has",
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
  "check.noFfmpeg": "ffmpeg missing: no converter (TV audio, DVDs). Later: sudo apt update && sudo apt install -y ffmpeg.",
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
Cinevia for Apple TV, iPhone, iPad and Mac: {appStore}.
Open the app, pick the server (it appears by itself on the same network), tap "Pair"; pair_device or the page
Pairing at {web} shows the code.

## 2. Check folders
In the browser {web} (admin, sources): are all film folders listed and readable? The diagnosis (status) names
folders the service cannot read. The catalogue fills in the background.

## 3. Add the server MCP
After installation the server has its own MCP (search, start films, matches, diagnosis, help). Create a token on the
server (read = look, control = start films, maintain = matches and jobs, manage = diagnosis and settings):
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
  "help.none": "The help has nothing on this. Say so openly instead of guessing; a person answers at support@juergenkoller.software.",
  "help.unsure": "Perhaps no topic answers this exactly; these come closest. If the answer is not in them, say so openly.",
  "help.more": "Other topics that may fit (help with topic):",
  "logs.head": "Log of {service} on {target}:",
  "logs.sudo": "Reading the log needs sudo with a password. The user runs this in their own terminal and pastes the lines:",
  "logs.notInstalled": "This service is not installed on the machine.",
  "logs.private": "Tokens and codes are blanked. Film titles, folders and addresses may be in it: do not pass it on without asking the user.",
  "maintain.restart": "Restart the Cinevia server on {target}. A running film pauses briefly.",
  "maintain.restart.done": "Restarted. Check with status.",
  "maintain.change_port": "Change the port of the Cinevia server on {target} to {port}. The configuration is copied first; if the server does not answer on the new port, the old one comes back. With Docker: change the Compose file instead (help, topic=change-port).",
  "maintain.change_port.done": "The server now answers at https://{host}:{port}/web/. Firewall in use? Open port {port} as well. A converter on the same machine needs the new port in /etc/cinevia/converter.env.",
  "maintain.rollback": "Put the previous version of the server on {target} back (script installation). The database is not changed back.",
  "maintain.rollback.done": "The previous version is back. Check with status.",
  "maintain.uninstall": "Remove Cinevia from {target}. Films, catalog and settings stay.",
  "maintain.uninstall.done": "Removed. The films, the catalog and the settings are still there; the app on the devices is deleted like any other.",
  "maintain.uninstall_with_data": "Remove Cinevia from {target} INCLUDING catalog, progress, watchlist, profiles and pairings. This cannot be undone without a backup. The films stay.",
  "maintain.uninstall_with_data.done": "Removed with all its data. The films and the small .cinevia.json files next to them are still there.",
  "maintain.notRunYet": "Nothing executed yet. Show the user what happens and the command; only after their clear OK call again with confirmed=true.",
  "maintain.sudo": "sudo needs a password, which this assistant neither knows nor asks for. The user runs it in their own terminal:",
  "maintain.failed": "Did not succeed. Look at the output above and at logs.",
};
