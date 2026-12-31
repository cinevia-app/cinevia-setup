# cinevia-setup

<img src="docs/images/logo.png" width="72" height="72" alt="Cinevia-Logo" align="right">

English: [README.md](README.md)

Ein kleiner lokaler MCP-Server, mit dem ein KI-Assistent (Claude Desktop, Claude Code, Codex, Cursor u. a.) dich von
der ersten Frage "Was ist Cinevia?" bis zum gekoppelten Fernseher begleitet. Er laeuft auf deinem Computer (stdio),
spricht per SSH mit dem Rechner, auf dem Cinevia laufen soll, und per Bonjour mit deinem Heimnetz.

Der Cinevia-Server bringt selbst einen MCP mit - aber erst, wenn er installiert ist. Fuer alles davor gibt es diesen.

**Neu hier?** [Schnelleinstieg mit deinem KI-Assistenten](https://cinevia-app.github.io/schnelleinstieg/): was der Assistent macht, was du machst, Schritt für Schritt.

## Einbinden

Am einfachsten mit Docker (Image `ghcr.io/cinevia-app/cinevia-setup`, amd64 und arm64). Claude Code:

```sh
claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup:1.3.1
```

Claude Desktop (`claude_desktop_config.json`), Cursor, VS Code (`mcp.json`) und andere (Pfad zu deinem `.ssh`-Ordner
ausgeschrieben, `~` wird dort nicht ersetzt):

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

`-i` haelt stdin offen (stdio), `-v ~/.ssh:...:ro` gibt deine SSH-Schluessel nur lesend in den Container,
`--network host` braucht nur die Suche per Bonjour (`find_servers`).

Ohne Docker, mit Node.js ab 20 und `ssh` (macOS und Linux haben es; Windows: OpenSSH-Client unter "Optionale
Features"): `npx -y github:cinevia-app/cinevia-setup` statt `docker run ...`.

Dann einfach fragen: *"Was ist Cinevia und wie richte ich es auf meinem Raspberry Pi ein?"* Die Werkzeuge antworten
englisch oder mit `language: "de"` deutsch; das uebernehmen Assistenten meist aus deiner Frage.

## Werkzeuge

Die Namen der Werkzeuge und ihrer Parameter sind englisch, die Antworten deutsch oder englisch (`language`).

| Werkzeug | Was es tut | aendert etwas? |
|---|---|---|
| `explain` | Was Cinevia ist, was man braucht (Rechner im Heimnetz, Filme als Dateien, App), Ablauf, Apps, Schauen unterwegs, Datenschutz | nein |
| `check_machine(host, user)` | per SSH: System, Architektur (64 Bit?), Speicher, Platz, systemd, vorhandene Installation (auch unter dem frueheren Namen), Port 8443; empfiehlt den Weg | nein |
| `install(host, user, film_folder, method)` | offizielle Wege aus der [Installationsanleitung](https://github.com/cinevia-app/cinevia/blob/main/docs/installation.de.md): `script` (install.sh), `deb`, `docker` | nur mit `confirmed=true` und `dry_run=false` |
| `find_servers` | Bonjour/mDNS: Cinevia-Server im lokalen Netz, auch aeltere Fassungen | nein |
| `pair_device(host, action)` | `sudo cinevia-server pairing` (Code fuer die App), `web-link` (Einmal-Link fuer den Browser), `confirm` | `confirm` gibt ein Geraet frei |
| `status(host)` | wertet `cinevia-server diagnose --json` und den Gesundheits-Endpunkt der Server-API aus, Probleme zuerst, mit naechstem Schritt | nein |
| `next_steps` | App laden, Ordner pruefen, Server-MCP einbinden (Schnipsel fuer Claude, Codex u. a.) | nein |
| `disc_guide` | wie DVD, Blu-ray, 4K UHD und HD DVD in Cinevia kommen: Laufwerk, Software, Befehle, Namen, Probleme | nein |
| `help(question oder topic)` | Antworten aus der gemeinsamen Cinevia-Hilfe: Dateien, Wiedergabe, Ton, Geräte, Profile, unterwegs, Datenschutz, Fehler | nein |
| `logs(host, user, service)` | letzte Protokollzeilen von Server, Umwandler oder Updater, Tokens und Codes geschwärzt | nein |
| `maintain(host, user, action)` | neu starten, Port ändern (geht bei Fehlschlag von selbst zurück), vorherige Version, deinstallieren mit oder ohne Daten | nur mit `confirmed=true` |

**Aeltere Fassungen.** Server der Version 1.0 haben eine deutsche Kommandozeile und die API v1; die Werkzeuge
erkennen das am Rechner und nehmen die alten Namen. Clients von cinevia-setup 1.0 duerfen die frueheren deutschen
Werkzeugnamen (`erklaeren`, `rechner_pruefen`, `installieren`, `server_finden`, `koppeln_helfen`, `status`,
`naechste_schritte`) weiter aufrufen: sie gelten als ausgeblendete Aliase und antworten wie bisher deutsch. Das
steckt alles in [`src/legacy-v1`](src/legacy-v1) und entfaellt mit Version 2.0.

## Umgebungsvariablen

| Variable | Wofuer |
|---|---|
| `CINEVIA_SETUP_SSH` | anderes ssh-Programm (Standard: `ssh` aus dem PATH) |
| `CINEVIA_SETUP_URL` | andere Quelle fuer install.sh und Archive (Standard: neueste Freigabe auf GitHub), nur `method=script` |

## Sicherheit

- **Jede Aktion mit Rueckfrage.** Jedes Ergebnis endet mit dem Hinweis an den Assistenten, vor dem naechsten Schritt
  zu fragen. `install` zeigt ohne `confirmed=true` nur den Befehl; Standard ist der Trockenlauf
  (Probelauf von install.sh, `apt-get --simulate`, `docker compose config`).
- **Nie Passwoerter.** SSH laeuft mit `BatchMode=yes` und deinen eigenen Schluesseln (`~/.ssh`); ohne Schluessel
  kommt ein Fehler mit der Anleitung (`ssh-copy-id`). `sudo` laeuft nur ohne Passwortabfrage (`sudo -n`); braucht es
  eines, zeigt das Werkzeug den Befehl, den du selbst im Terminal eingibst.
- **Eingaben geprueft.** Rechner- und Nutzernamen ohne Optionen und Shell-Zeichen, Ordner nur absolut und sicher
  gequotet, Kopplungscodes nur sechs Ziffern.
- **Keine Telemetrie**, kein Speichern, keine Verbindung nach aussen ausser dem, was die Installation selbst
  braucht (sie laedt auf dem Zielrechner von GitHub).

## Entwickeln

```sh
npm install
npm test                # Vitest, ssh und Bonjour als Attrappe
npm run language-check  # Code und Doku sind englisch
npm run build           # dist/
npx @modelcontextprotocol/inspector node dist/index.js
```

Aufbau: `src/server.ts` (Werkzeuge registrieren), `src/tools/*.ts` (je Werkzeug), `src/ssh.ts` (System-ssh,
Pruefung, Fehlertexte), `src/locales` (Texte: `en.ts` Quelle, `de.ts` Uebersetzung), `src/legacy-v1` (Version 1.0).
Code, Bezeichner, Kommentare und Doku sind englisch; Beitraege: [CONTRIBUTING.md](CONTRIBUTING.md). Mehr fuer
Agenten: [AGENTS.md](AGENTS.md).

## Lizenz

Apache-2.0, siehe [LICENSE](LICENSE).
