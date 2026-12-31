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
   oder im Netz. Noch auf Discs? **disc_guide** erklärt DVD, Blu-ray, 4K UHD und HD DVD.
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
  "explain.apps": `# Die Apps
Cinevia für **Apple TV, iPhone, iPad und Mac** gibt es im App Store: {appStore}. Eine App für andere Fernseher gibt es nicht.
Im selben Netz findet die App den Server von selbst; sonst die Adresse eingeben. Danach koppeln (pair_device).
VC-1-Bild (manche Blu-rays, viele HD DVDs) braucht App 1.0.1 oder neuer.`,
  "explain.remoteAccess": `# Unterwegs schauen
Geht ab Server 2.2.0, ist ab Werk aus und kommt ohne fremden Dienst aus. Einschalten macht der Mensch, nicht ein Assistent:
1. Browser: https://<rechner>.local:8443/web/, "Koppeln", Abschnitt "Zugriff aus dem Internet", Einschalten. Der Server öffnet
   einen eigenen Port, meist 48443, über den man nur schauen kann.
2. Router: TCP 48443 an den Server-Rechner weiterleiten. **Nie den normalen Port 8443 freigeben**, kein "Exposed Host", keine DMZ.
3. Zugriff testen, dann die Adresse eintragen (am besten einen DynDNS-Namen) und noch einmal testen.
4. "Gerät für unterwegs einladen": Link (7 Tage) oder Code mit 16 Zeichen (10 Minuten), einmal und für ein Gerät.
Teilt der Anbieter die Adresse (DS-Lite, CGNAT), hilft keine Portfreigabe: nach einer öffentlichen IPv4-Adresse fragen oder ein VPN nehmen.
Anleitung mit Routern: {url}`,
  "discs.overview": `# Discs in Cinevia bringen
Der Server liest Dateien, keine Discs. Die Dateien macht ein Rechner mit Laufwerk (macOS oder Linux), mit dem Leitfaden und den
kostenlosen Werkzeugen aus **cinevia-sichern**: {repo}

| Disc | Laufwerk | Software | Ergebnis |
|---|---|---|---|
| DVD | jedes DVD- oder Blu-ray-Laufwerk | libdvdcss, dvdbackup | Abbild der Disc |
| Blu-ray | jedes Blu-ray-Laufwerk | MakeMKV | Abbild der Disc |
| 4K UHD | BDXL-Laufwerk im LibreDrive-Modus | MakeMKV | Abbild der Disc |
| HD DVD | HD-DVD-Laufwerk, etwa das externe der Xbox 360 | MakeMKV, ffmpeg | MKV |

Immer dieselben drei Schritte:
\`\`\`sh
tools/rip.sh the-matrix "The Matrix (1999)"   # Disc lesen und entschlüsseln
tools/verify.sh the-matrix                     # gegen die Prüfsumme prüfen
tools/file.sh the-matrix                       # in die Mediathek legen
\`\`\`
Bild und Ton werden nie umgerechnet. DVD, Blu-ray, 4K und HD DVD desselben Films bleiben in Cinevia getrennte Einträge.
Ob du eine Disc sichern darfst, regelt jedes Land anders: {docs}/legal.md
Software installieren: {docs}/software.md
Der Leitfaden ist englisch.`,
  "discs.dvd": `# DVD
1. Jedes DVD- oder Blu-ray-Laufwerk. libdvdcss, dvdbackup und mkisofs installieren ({docs}/software.md).
2. tools/rip.sh <kurzname> "Titel (Jahr)", dann tools/verify.sh und tools/file.sh. Dauert 15 bis 30 Minuten.
3. Heraus kommt ein Abbild mit Menüs, allen Tonspuren und Untertiteln.
Das Apple TV hat keinen eigenen MPEG-2-Decoder; läuft eine DVD dort nicht gut, rechnet der Umwandler des Servers eine H.264-Fassung.
Kapitel: {docs}/dvd.md`,
  "discs.bluray": `# Blu-ray
1. Jedes Blu-ray-Laufwerk und MakeMKV ({docs}/software.md).
2. tools/rip.sh <kurzname> "Titel (Jahr)", dann tools/verify.sh und tools/file.sh. Dauert 30 bis 90 Minuten.
3. Heraus kommt ein Abbild der ganzen Disc. In die Mediathek gehört das Abbild, nicht der ausgepackte Ordner BDMV.
Discs, die nur DTS- oder TrueHD-Ton haben: der Umwandler des Servers legt eine Tondatei in E-AC-3 daneben, das Original bleibt.
Kapitel: {docs}/blu-ray.md`,
  "discs.uhd": `# 4K UHD
1. Das Laufwerk muss BDXL lesen und im Modus **LibreDrive** laufen. Prüfen: makemkvcon info disc:0 | grep -i libredrive
   muss "Using LibreDrive mode" melden. Welche Laufwerke das können: {docs}/drives.md
2. MakeMKV mit gültigem Schlüssel: der kostenlose Beta-Schlüssel oder ein gekaufter ({docs}/software.md). Die Schlüssel der meisten Discs kommen von selbst.
3. tools/rip.sh <kurzname> "Titel (Jahr)", dann tools/verify.sh und tools/file.sh. Dauert bis zu zwei Stunden, 50 bis 100 GB.
HDR und Dolby Vision bleiben, wie sie auf der Disc sind.
Kapitel: {docs}/4k-uhd.md`,
  "discs.hddvd": `# HD DVD
1. **Laufwerk:** ein HD-DVD-Laufwerk, meist das externe der Xbox 360 (USB, eigenes Netzteil, keine Konsole nötig). Ein
   Blu-ray-Laufwerk liest keine HD DVD.
2. **Die richtige Seite:** Kombi-Discs haben auf einer Seite die HD DVD, auf der anderen eine normale DVD. Die HD-Seite hat den
   Ordner HVDVD_TS, die DVD-Seite VIDEO_TS.
3. **Lesen:** tools/rip.sh <kurzname> "Titel (Jahr)", dann tools/verify.sh und tools/file.sh. Dauert etwa eine Stunde. Von Hand mit
   MakeMKV: makemkvcon --minlength=600 mkv disc:0 0 <ordner>. Die Funktion backup geht bei HD DVDs nicht ("Backup failed").
4. **Name:** Die Datei muss auf "HD DVD" enden, etwa Miami Vice (2006) HD DVD.mkv. Sonst hält Cinevia sie für eine Blu-ray.
5. **Abspielen:** braucht Server 2.1 oder neuer; die meisten Discs haben VC-1, das die App ab Version 1.0.1 spielt.
Bild und Ton werden nicht umgerechnet. Ein Rohabbild der Disc bleibt verschlüsselt; es ist eine Sicherungskopie und lässt sich nicht abspielen.
Bisher mit einer Disc an einem Mac erprobt; Berichte sind willkommen.
Kapitel: {docs}/hd-dvd.md`,
  "discs.series": `# Serien
Jede Disc wie einen Film lesen, mit den Folgen im Namen:
\`\`\`sh
tools/rip.sh the-x-files-s01-d1 "The X-Files S01E01-E04"
\`\`\`
Cinevia teilt die Disc in der Reihenfolge der Playlist-Nummern in Folgen auf. Diese Reihenfolge stimmt nicht immer: die erste Folge
mit der Hülle oder einem Episodenführer vergleichen, bevor der Rest in die Mediathek kommt.
Kapitel: {docs}/series.md, Namen und Ordner: {docs}/filing.md`,
  "discs.problems": `# Wenn eine Disc nicht geht
- **Laufwerk sieht die Disc nicht:** falsche Art Laufwerk (HD DVD, 4K UHD) oder ein USB-Laufwerk mit zu wenig Strom: {docs}/drives.md
- **MakeMKV: Schlüssel oder Registrierung abgelaufen:** aktuellen Beta-Schlüssel oder einen gekauften eintragen: {docs}/software.md
- **4K UHD "OS access mode":** das Laufwerk ist nicht im LibreDrive-Modus: {docs}/drives.md
- **HD DVD "Backup failed":** mkv statt backup verwenden: {docs}/hd-dvd.md
- **Lesefehler:** Disc reinigen, noch einmal lesen, anderes Laufwerk versuchen. Eine Kopie prüfen: {docs}/checking.md
- **Kopiert, fehlt aber in Cinevia:** Liegt die Datei in einer Quelle, ist sie für den Nutzer cinevia lesbar und heißt sie "Titel (Jahr)"? {docs}/filing.md`,
  "discs.next": "welche Art Disc und welches Laufwerk der Nutzer hat",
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
  "check.noFfmpeg": "ffmpeg fehlt: ohne Umwandler (Ton für Fernseher, DVDs). Nachholen: sudo apt update && sudo apt install -y ffmpeg.",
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
Cinevia für Apple TV, iPhone, iPad und Mac: {appStore}.
App öffnen, den Server wählen (er erscheint von selbst im selben Netz), "Koppeln" antippen; den Code zeigt
pair_device oder die Seite Kopplung unter {web}.

## 2. Ordner prüfen
Im Browser {web} (Verwaltung, Quellen): sind alle Filmordner eingetragen und lesbar? Die Diagnose (status) nennt
Ordner, die der Dienst nicht lesen kann. Der Katalog füllt sich im Hintergrund.

## 3. Server-MCP einbinden
Nach der Installation bringt der Server selbst einen MCP mit (Suche, Filme starten, Zuordnung, Diagnose, Hilfe). Token am Server
anlegen (read = ansehen, control = Filme starten, maintain = Zuordnungen und Aufträge, manage = Diagnose und Einstellungen):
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
  "help.none": "Die Hilfe hat dazu nichts. Das offen sagen statt raten; ein Mensch antwortet unter support@juergenkoller.software.",
  "help.unsure": "Vielleicht beantwortet kein Thema das genau; diese kommen am nächsten. Steht die Antwort nicht darin, das offen sagen.",
  "help.more": "Weitere Themen, die passen könnten (help mit topic):",
  "logs.head": "Protokoll von {service} auf {target}:",
  "logs.sudo": "Das Protokoll zu lesen braucht sudo mit Passwort. Der Nutzer führt das im eigenen Terminal aus und fügt die Zeilen ein:",
  "logs.notInstalled": "Dieser Dienst ist auf dem Rechner nicht installiert.",
  "logs.private": "Tokens und Codes sind geschwärzt. Filmtitel, Ordner und Adressen können darin stehen: nicht ohne Rückfrage weitergeben.",
  "maintain.restart": "Den Cinevia-Server auf {target} neu starten. Ein laufender Film hält kurz an.",
  "maintain.restart.done": "Neu gestartet. Mit status prüfen.",
  "maintain.change_port": "Den Port des Cinevia-Servers auf {target} auf {port} ändern. Die Konfiguration wird vorher kopiert; antwortet der Server am neuen Port nicht, kommt der alte zurück. Bei Docker stattdessen die Compose-Datei ändern (help, topic=change-port).",
  "maintain.change_port.done": "Der Server antwortet jetzt unter https://{host}:{port}/web/. Firewall in Benutzung? Dort Port {port} auch öffnen. Ein Umwandler auf demselben Rechner braucht den neuen Port in /etc/cinevia/converter.env.",
  "maintain.rollback": "Die vorherige Version des Servers auf {target} zurückholen (Installation mit Skript). Die Datenbank wird nicht zurückgesetzt.",
  "maintain.rollback.done": "Die vorherige Version ist zurück. Mit status prüfen.",
  "maintain.uninstall": "Cinevia von {target} entfernen. Filme, Katalog und Einstellungen bleiben.",
  "maintain.uninstall.done": "Entfernt. Filme, Katalog und Einstellungen sind noch da; die App auf den Geräten wird wie jede andere gelöscht.",
  "maintain.uninstall_with_data": "Cinevia von {target} entfernen, EINSCHLIESSLICH Katalog, Fortschritt, Merkliste, Profilen und Kopplungen. Ohne Sicherung ist das nicht rückgängig zu machen. Die Filme bleiben.",
  "maintain.uninstall_with_data.done": "Mit allen Daten entfernt. Die Filme und die kleinen .cinevia.json-Dateien daneben sind noch da.",
  "maintain.notRunYet": "Noch nichts ausgeführt. Dem Nutzer zeigen, was geschieht, und den Befehl; erst nach klarem Ja erneut mit confirmed=true aufrufen.",
  "maintain.sudo": "sudo braucht ein Passwort, das dieser Assistent weder kennt noch erfragt. Der Nutzer führt es im eigenen Terminal aus:",
  "maintain.failed": "Hat nicht geklappt. Die Ausgabe oben und logs ansehen.",
};
