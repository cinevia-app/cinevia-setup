import { type Sprache, rueckfrage, t } from "../sprache.js";
import { DOKU_INSTALLATION, DOKU_INSTALLATION_EN } from "../konstanten.js";

export type Thema = "ueberblick" | "voraussetzungen" | "ablauf" | "datenschutz";

const DE: Record<Thema, string> = {
  ueberblick: `# Cinevia in einem Satz
Cinevia ist ein eigener Filmserver fuer zu Hause: ein kleiner Rechner im Heimnetz (etwa ein Raspberry Pi) haelt deine
Filme als Dateien bereit, und die Cinevia-App auf Apple TV, iPhone, iPad oder Mac spielt sie ab - ohne Cloud, ohne
Konto bei einem Anbieter. Der Server baut einen Katalog mit Bildern und Beschreibungen, merkt sich, wo du stehst, und
wandelt bei Bedarf Ton und DVDs fuer den Fernseher um.`,
  voraussetzungen: `# Was du brauchst
1. **Einen Rechner im Heimnetz**, der eingeschaltet bleibt: Raspberry Pi 4 oder 5 mit **64-Bit**-System, oder jeder
   Rechner mit Debian, Ubuntu oder Raspberry Pi OS (arm64 oder amd64), systemd, etwa 200 MB frei. Ohne systemd
   (etwa ein NAS): Docker.
2. **Die Filme als Dateien** (.mkv, .mp4, .m2ts, .iso/.img, DVD- und Blu-ray-Ordner) auf einer Platte am Rechner
   oder im Netz.
3. **Die Cinevia-App** auf Apple TV, iPhone, iPad oder Mac.
4. **SSH-Zugang** von diesem Computer auf den Server-Rechner mit Schluessel (einmalig: ssh-copy-id nutzer@rechner),
   damit dieser Assistent pruefen und installieren kann. Passwoerter tippst du immer selbst.`,
  ablauf: `# Ablauf
1. **rechner_pruefen** - passt der Rechner? (System, 64 Bit, Speicher, Platz, systemd, alte Installation, Port 8443)
2. **installieren** - erst als Trockenlauf, dann nach deiner Zustimmung wirklich (install.sh, Debian-Paket oder Docker).
3. Im Browser **https://<rechner>.local:8443/web/** oeffnen: Zugang anlegen, Ordner mit den Filmen waehlen.
4. **server_finden** - findet den Server im Netz (Bonjour), so wie die App ihn findet.
5. **koppeln_helfen** - App oeffnen, Server waehlen, "Koppeln"; das Werkzeug holt den sechsstelligen Code vom Server.
6. **status** - Diagnose des Servers mit Einschaetzung und naechstem Schritt.
7. **naechste_schritte** - App laden, Ordner pruefen, den Server-MCP in deinen Assistenten einbinden.`,
  datenschutz: `# Datenschutz
Dieses Werkzeug laeuft auf deinem Computer, sendet keine Telemetrie und speichert nichts. Es spricht nur per SSH mit
dem Rechner, den du nennst, und per Bonjour im eigenen Netz. Der Server laedt das Programm von GitHub; die Filme
bleiben bei dir. Passwoerter werden nie erfragt oder gespeichert.`,
};

const EN: Record<Thema, string> = {
  ueberblick: `# Cinevia in one sentence
Cinevia is your own film server at home: a small machine on your home network (e.g. a Raspberry Pi) serves your films
as files, and the Cinevia app on Apple TV, iPhone, iPad or Mac plays them - no cloud, no account with a provider. The
server builds a catalogue with artwork and descriptions, remembers where you stopped and converts audio and DVDs for
the TV when needed.`,
  voraussetzungen: `# What you need
1. **A machine on your home network** that stays on: Raspberry Pi 4 or 5 with a **64-bit** OS, or any machine with
   Debian, Ubuntu or Raspberry Pi OS (arm64 or amd64), systemd, about 200 MB free. Without systemd (e.g. a NAS): Docker.
2. **Your films as files** (.mkv, .mp4, .m2ts, .iso/.img, DVD and Blu-ray folders) on a disk at the machine or on the
   network.
3. **The Cinevia app** on Apple TV, iPhone, iPad or Mac.
4. **SSH access** from this computer to the server machine with a key (once: ssh-copy-id user@host), so this assistant
   can check and install. You always type passwords yourself.`,
  ablauf: `# Steps
1. **rechner_pruefen** - is the machine suitable? (OS, 64-bit, memory, disk, systemd, old installation, port 8443)
2. **installieren** - first as a dry run, then for real after your OK (install.sh, Debian package or Docker).
3. Open **https://<host>.local:8443/web/** in a browser: create the login, choose the film folders.
4. **server_finden** - finds the server on the network (Bonjour), the way the app does.
5. **koppeln_helfen** - open the app, pick the server, "Pair"; the tool fetches the six-digit code from the server.
6. **status** - server diagnosis with an assessment and the next step.
7. **naechste_schritte** - get the app, check folders, add the server MCP to your assistant.`,
  datenschutz: `# Privacy
This tool runs on your computer, sends no telemetry and stores nothing. It only talks to the machine you name via SSH
and to your own network via Bonjour. The server downloads the program from GitHub; your films stay with you. Passwords
are never asked for or stored.`,
};

export function erklaeren(sprache: Sprache = "de", thema?: Thema): string {
  const texte = sprache === "en" ? EN : DE;
  const teile = thema ? [texte[thema]] : (Object.keys(texte) as Thema[]).map((k) => texte[k]);
  const doku = t(sprache, `Anleitung: ${DOKU_INSTALLATION}`, `Guide: ${DOKU_INSTALLATION_EN}`);
  return teile.join("\n\n") + `\n\n${doku}` +
    rueckfrage(sprache, t(sprache, "etwa: Rechnername und Nutzer fuer rechner_pruefen erfragen", "e.g. ask for host and user for rechner_pruefen"));
}
