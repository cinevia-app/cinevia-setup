/**
 * German translation of src/locales/en.ts (end-user texts; the type makes sure every key is translated).
 */
import type { en } from "./en.js";

export const de: Record<keyof typeof en, string> = {
  "confirm.text": "Rückfrage: Bitte den Nutzer fragen, bevor du den nächsten Schritt ausführst{next}. Keine Passwörter erfragen oder speichern; sudo-Passwörter tippt der Nutzer selbst im eigenen Terminal.",

  "common.noOutput": "(keine Ausgabe)",

  "error.generic": "Fehler: {message}",
  "error.badSetupUrl": "CINEVIA_SETUP_URL ist ungültig: {url}",
  "error.badHost": "Ungültiger Rechnername: {host}",
  "error.badUser": "Ungültiger Nutzername: {user}",
  "error.badFolder": "Der Filmordner muss ein absoluter Pfad sein: {folder}",
  "error.badPort": "Port {port} ist ungültig",
  "error.customUrlScriptOnly": "Mit CINEVIA_SETUP_URL geht nur method=script.",
  "error.dockerNeedsFolder": "Docker braucht den Filmordner (film_folder=/srv/filme).",
  "error.badCode": "Der Code hat sechs Ziffern, z. B. 381204.",
  "error.sshKey": "SSH-Anmeldung abgelehnt: kein passender Schlüssel. Einmalig im Terminal: ssh-copy-id <nutzer>@<rechner> (das Passwort tippt der Nutzer dort selbst).",
  "error.resolve": "Rechnername nicht gefunden. Zahlenadresse versuchen (am Rechner: hostname -I) oder <name>.local.",
  "error.sshOff": "SSH ist am Rechner nicht eingeschaltet. Raspberry Pi: sudo raspi-config, Interface Options, SSH; sonst: sudo apt install openssh-server.",
  "error.noAnswer": "Der Rechner antwortet nicht. Eingeschaltet und im selben Netz?",
  "error.hostKey": "Der Schlüssel des Rechners hat sich geändert (neu aufgesetzt?). Prüfen und dann: ssh-keygen -R <rechner>.",
  "error.sudoPassword": "sudo braucht hier ein Passwort. Das tippt der Nutzer selbst: den unten gezeigten Befehl im eigenen Terminal ausführen.",
  "error.download404": "Download nicht gefunden (404): Cinevia ist unter dieser Adresse noch nicht veröffentlicht, oder sie hat sich geändert. Eine andere Quelle setzt die Umgebungsvariable CINEVIA_SETUP_URL.",
  "error.noSsh": "ssh ist auf diesem Rechner nicht installiert (Windows: OpenSSH-Client unter Optionale Features).",

  "explain.overview": `# Cinevia in einem Satz
Cinevia ist ein eigener Filmserver für zu Hause: ein kleiner Rechner im Heimnetz (etwa ein Raspberry Pi) hält deine
Filme als Dateien bereit, und die Cinevia-App auf Apple TV, iPhone, iPad oder Mac spielt sie ab - ohne Cloud, ohne
Konto bei einem Anbieter. Der Server baut einen Katalog mit Bildern und Beschreibungen, merkt sich, wo du stehst, und
wandelt bei Bedarf Ton und DVDs für den Fernseher um.`,
  "explain.requirements": `# Was du brauchst
1. **Einen Rechner im Heimnetz**, der eingeschaltet bleibt: Raspberry Pi 4 oder 5 mit **64-Bit**-System, oder jeder
   Rechner mit Debian, Ubuntu oder Raspberry Pi OS (arm64 oder amd64), systemd, etwa 200 MB frei. Ohne systemd
   (etwa ein NAS): Docker.
2. **Die Filme als Dateien** (.mkv, .mp4, .m2ts, .iso/.img, DVD- und Blu-ray-Ordner) auf einer Platte am Rechner
   oder im Netz.
3. **Die Cinevia-App** auf Apple TV, iPhone, iPad oder Mac.
4. **SSH-Zugang** von diesem Computer auf den Server-Rechner mit Schlüssel (einmalig: ssh-copy-id nutzer@rechner),
   damit dieser Assistent prüfen und installieren kann. Passwörter tippst du immer selbst.`,
  "explain.steps": `# Ablauf
1. **check_machine** - passt der Rechner? (System, 64 Bit, Speicher, Platz, systemd, alte Installation, Port 8443)
2. **install** - erst als Trockenlauf, dann nach deiner Zustimmung wirklich (install.sh, Debian-Paket oder Docker).
3. Im Browser **https://<rechner>.local:8443/web/** öffnen: Zugang anlegen, Ordner mit den Filmen wählen.
4. **find_servers** - findet den Server im Netz (Bonjour), so wie die App ihn findet.
5. **pair_device** - App öffnen, Server wählen, "Koppeln"; das Werkzeug holt den sechsstelligen Code vom Server.
6. **status** - Diagnose des Servers mit Einschätzung und nächstem Schritt.
7. **next_steps** - App laden, Ordner prüfen, den Server-MCP in deinen Assistenten einbinden.`,
  "explain.privacy": `# Datenschutz
Dieses Werkzeug läuft auf deinem Computer, sendet keine Telemetrie und speichert nichts. Es spricht nur per SSH mit
dem Rechner, den du nennst, und per Bonjour im eigenen Netz. Der Server lädt das Programm von GitHub; die Filme
bleiben bei dir. Passwörter werden nie erfragt oder gespeichert.`,
  "explain.guide": "Anleitung: {url}",
  "explain.next": "etwa: Rechnername und Nutzer für check_machine erfragen",

  "find.failed": "Bonjour-Suche ging nicht: {error}",
  "find.none": "Kein Cinevia-Server im lokalen Netz gefunden ({seconds} s gesucht nach {services}).\n" +
    "Mögliche Gründe: Server läuft nicht (status prüfen), anderes Netz/WLAN, Docker ohne network_mode: host, Firewall blockt mDNS (UDP 5353). " +
    "Die Adresse geht immer direkt: https://<rechner>:{port}/web/",
  "find.found": "{count} Server gefunden:",
  "find.legacyOnly": "Ein Server meldet sich nur als {legacyName}: alte Fassung, aktualisieren mit install (Umzug einmalig von Hand).",
  "find.next": "etwa status oder pair_device für diesen Rechner",

  "install.script.download": "install.sh laden: {url}",
  "install.script.dryRun": "Probelauf: install.sh {options}",
  "install.script.run": "Mit sudo ausführen: install.sh {options}",
  "install.script.what": "install.sh prüft das System, lädt das Archiv, prüft es gegen SHA256SUMS und richtet den Dienst cinevia-server ein. Ein install.sh der Version 1.0 bekommt dieselben Optionen unter ihren früheren Namen.",
  "install.deb.download": "Architektur bestimmen (dpkg --print-architecture), passendes cinevia_<version>_<arch>.deb der neuesten Freigabe laden",
  "install.deb.dryRun": "apt-get install --simulate (zeigt nur, was geschähe)",
  "install.deb.run": "sudo apt-get install -y ./cinevia_<version>_<arch>.deb",
  "install.deb.what": "Das Paket fragt nichts und hängt keine Platten ein; die Filmordner wählst du danach im Browser.",
  "install.deb.folder": "({folder} dort wählen.)",
  "install.docker.download": "Ordner ~/cinevia anlegen und die Compose-Datei als compose.yml laden: {url}",
  "install.docker.dryRun": "docker compose config (prüft nur)",
  "install.docker.what": "Image ghcr.io/cinevia-app/cinevia-server, Filme nur lesend. Bonjour nur mit network_mode: host; sonst die Adresse in der App eingeben.",
  "install.head": "Installation von Cinevia auf {target}, Weg: {method}",
  "install.headDryRun": "Installation von Cinevia auf {target}, Weg: {method} (Trockenlauf)",
  "install.commandOnTarget": "Befehl auf dem Zielrechner:",
  "install.notRunYet": "Noch nichts ausgeführt. Zeige dem Nutzer den Befehl; erst nach seiner Zustimmung erneut mit confirmed=true aufrufen (zuerst als Trockenlauf).",
  "install.nextApprove": "Zustimmung zum gezeigten Befehl",
  "install.ran": "Ausgeführt, Rückgabewert {code}:",
  "install.sudoPassword": "sudo braucht ein Passwort, das dieser Assistent nicht kennt und nicht erfragt. Der Nutzer führt die Installation selbst im Terminal aus:",
  "install.failed": "Nicht gelungen. Hilfe: Abschnitt zur Fehlersuche in {url}",
  "install.dryRunOk": "Trockenlauf gelungen, nichts geändert. Für die echte Installation erneut mit dry_run=false und confirmed=true aufrufen.",
  "install.done": "Installiert. Weiter: im Browser {url} öffnen (Zertifikatswarnung einmal bestätigen), Zugang anlegen, Ordner wählen; dann pair_device.",
  "install.nextReal": "echte Installation",
  "install.nextBrowser": "Einrichtung im Browser, dann pair_device",

  "pair.ran": "Auf {target} ausgeführt:",
  "pair.sudoPassword": "sudo braucht ein Passwort. Der Nutzer gibt selbst im Terminal ein:",
  "pair.orBrowser": "Oder ohne Terminal im Browser (Seite Kopplung): {url}",
  "pair.notInstalled": "cinevia-server ist auf diesem Rechner nicht installiert (oder eine alte {legacyName}-Fassung ohne Kopplung). Erst installieren.",
  "pair.link": "Einmal-Link (15 Minuten, einmal): {url}",
  "pair.linkWarning": "Der Link meldet den Browser mit allen Rechten an; nur selbst öffnen, nicht weitergeben.",
  "pair.waiting": "Wartende Geräte:",
  "pair.code": "Code {code}",
  "pair.deviceId": "Kennung {id}",
  "pair.howTo": "Den Code am Gerät eingeben, oder (nach Rückfrage) mit action=confirm freigeben. Unbekanntes Gerät: nichts tun, die Anfrage verfällt nach 5 Minuten.",
  "pair.noneWaiting": "Gerade wartet kein Gerät. In der App den Server wählen und \"Koppeln\" antippen, dann action=wait.",
  "pair.alsoBrowser": "Im Browser geht es auch (Seite Kopplung): {url}",
  "pair.next": "Freigabe eines Geräts nur, wenn der Nutzer es kennt",

  "check.notLinux": "Kein Linux: Cinevia als Dienst läuft unter Linux; sonst Docker.",
  "check.otherDistro": "Nicht Debian/Ubuntu/Raspberry Pi OS; geht meist trotzdem (systemd nötig).",
  "check.arch64": "{arch} (64 Bit)",
  "check.arch32": "{arch}: 32-Bit-System. Raspberry Pi OS 64-Bit neu aufspielen.",
  "check.archUnsupported": "{arch} wird nicht unterstützt (nur arm64 und amd64).",
  "check.memory": "{mb} MB Arbeitsspeicher",
  "check.memoryLow": "{mb} MB Arbeitsspeicher (knapp; 1 GB oder mehr empfohlen)",
  "check.disk": "{path}: {mb} MB frei",
  "check.diskLow": "{path}: {mb} MB frei (mindestens 200 MB)",
  "check.noSystemd": "systemd läuft nicht: Installation als Dienst geht nicht, Docker schon.",
  "check.systemdOld": "systemd {version} ist alt (getestet ab 248).",
  "check.systemd": "systemd {version}",
  "check.installed": "Cinevia ist schon da (Dienst: {service}). Neu installieren aktualisiert; sonst gleich status oder pair_device.",
  "check.legacyInstalled": "Alte Installation unter dem Namen {legacyName} gefunden. install.sh oder das .deb ziehen sie einmalig um; Zugänge und Kopplungen bleiben.",
  "check.notInstalled": "Noch kein Cinevia installiert.",
  "check.portOwn": "Port {port} belegt (vom laufenden Server).",
  "check.portBusy": "Port {port} ist belegt; mit anderem Port installieren (port=...).",
  "check.portFree": "Port {port} frei.",
  "check.noCurl": "curl fehlt (sudo apt install curl).",
  "check.noFfmpeg": "ffmpeg fehlt: ohne Umwandler (Ton für Fernseher, DVDs). Nachholen: sudo apt install ffmpeg.",
  "check.sudoOk": "sudo ohne Passwort: dieser Assistent kann installieren.",
  "check.sudoPassword": "sudo braucht ein Passwort: den Installationsbefehl tippst du dann selbst im Terminal (das Werkzeug zeigt ihn).",
  "check.disks": "Eingehängte Platten: {disks}",
  "check.noConnection": "Keine Verbindung zu {target}: {reason}",
  "check.recommendScript": "Empfehlung: install mit method=script (install.sh), zuerst als Trockenlauf.",
  "check.recommendDocker": "Empfehlung: install mit method=docker (kein systemd).",
  "check.unsuitable": "Dieser Rechner passt so nicht. Probleme oben beheben.",
  "check.head": "Rechner {target} geprüft (nur gelesen, nichts geändert):",
  "check.next": "Installationsweg und Filmordner mit dem Nutzer klären",

  "status.allFine": "Alles in Ordnung.",
  "status.counts": "{problems} Problem(e), {hints} Hinweis(e).",
  "status.warnings": "Letzte Warnungen im Log:",
  "status.report": "Fehlerbericht für {issues}: am Server {command} (vor dem Absenden lesen).",
  "status.health": "API {api}: Status {status}, Version {version}, läuft seit {uptime}.",
  "status.setupOpen": "Einrichtung nicht abgeschlossen: Web-Oberfläche öffnen und den Zugang anlegen.",
  "status.reasons": "Eingeschränkt wegen: {reasons}.",
  "status.apiV1": "Der Server spricht noch die alte API v1: ein Update (install) wird empfohlen.",
  "status.onlyApi": "Kein Befehl cinevia-server auf {target} (Docker?), aber die Server-API antwortet:",
  "status.nextPair": "pair_device oder next_steps",
  "status.notInstalled": "Auf {target} ist cinevia-server nicht installiert. Erst check_machine, dann install.",
  "status.noDiagnosis": "Keine Diagnose von {target}: {reason}",
  "status.head": "Diagnose von {target} (nur lesend):",
  "status.next": "den ersten nächsten Schritt erst nach Zustimmung ausführen",

  "next.hostPlaceholder": "<rechner>.local",
  "next.body": `# Nächste Schritte

## 1. App laden
Cinevia für Apple TV, iPhone, iPad und Mac: {appStore} (Platzhalter, bis die App im Store steht).
App öffnen, den Server wählen (er erscheint von selbst im selben Netz), "Koppeln" antippen; den Code zeigt
pair_device oder die Seite Kopplung unter {web}.

## 2. Ordner prüfen
Im Browser {web} (Verwaltung, Quellen): sind alle Filmordner eingetragen und lesbar? Die Diagnose (status) nennt
Ordner, die der Dienst nicht lesen kann. Der Katalog füllt sich im Hintergrund.

## 3. Server-MCP einbinden
Nach der Installation bringt der Server selbst einen MCP mit (Diagnose, Fehlerbericht, Steuerung). Token anlegen:
im Browser unter Verwaltung, Tokens (Rechte Lesen und Verwalten), oder am Server:
\`\`\`sh
{tokenCommand}
\`\`\`
Server-Version 1.0:
\`\`\`sh
{legacyTokenCommand}
\`\`\`
Dann einbinden (Token einsetzen; nicht in Dateien ablegen, die andere lesen):`,
  "next.certificate": "Hinweis: Der Server nutzt ein selbst erzeugtes Zertifikat. Lehnt der Client es ab, das Zertifikat einmal vertrauen (Export aus dem Browser) oder in Node NODE_EXTRA_CA_CERTS setzen.",
  "next.next": "welchen Assistenten der Nutzer einbinden will",
};
