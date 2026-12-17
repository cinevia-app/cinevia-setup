# cinevia-setup

<img src="docs/bilder/logo.png" width="72" height="72" alt="Cinevia-Logo" align="right">

English: [README.md](README.md)

Ein kleiner lokaler MCP-Server, mit dem ein KI-Assistent (Claude Desktop, Claude Code, Codex, Cursor u. a.) dich von
der ersten Frage "Was ist Cinevia?" bis zum gekoppelten Fernseher begleitet. Er laeuft auf deinem Computer (stdio),
spricht per SSH mit dem Rechner, auf dem Cinevia laufen soll, und per Bonjour mit deinem Heimnetz.

Der Cinevia-Server bringt selbst einen MCP mit - aber erst, wenn er installiert ist. Fuer alles davor gibt es diesen.

## Einbinden

Am einfachsten mit Docker (Image `ghcr.io/cinevia-app/cinevia-setup`, amd64 und arm64). Claude Code:

```sh
claude mcp add cinevia-setup -- docker run -i --rm --network host -v ~/.ssh:/home/node/.ssh:ro ghcr.io/cinevia-app/cinevia-setup:1.0.0
```

Claude Desktop (`claude_desktop_config.json`), Cursor, VS Code (`mcp.json`) und andere (Pfad zu deinem `.ssh`-Ordner
ausgeschrieben, `~` wird dort nicht ersetzt):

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

`-i` haelt stdin offen (stdio), `-v ~/.ssh:...:ro` gibt deine SSH-Schluessel nur lesend in den Container,
`--network host` braucht nur die Suche per Bonjour (`server_finden`).

Ohne Docker, mit Node.js ab 20 und `ssh` (macOS und Linux haben es; Windows: OpenSSH-Client unter "Optionale
Features"): `npx -y github:cinevia-app/cinevia-setup` statt `docker run ...`.

Dann einfach fragen: *"Was ist Cinevia und wie richte ich es auf meinem Raspberry Pi ein?"*

## Werkzeuge

| Werkzeug | Was es tut | aendert etwas? |
|---|---|---|
| `erklaeren` | Was Cinevia ist, was man braucht (Rechner im Heimnetz, Filme als Dateien, App), Ablauf, Datenschutz | nein |
| `rechner_pruefen(host, user)` | per SSH: System, Architektur (64 Bit?), Speicher, Platz, systemd, alte Cinevia/Filmhort-Installation, Port 8443; empfiehlt den Weg | nein |
| `installieren(host, user, filmordner, art)` | offizielle Wege aus der [Installationsanleitung](https://github.com/cinevia-app/cinevia/blob/main/docs/installation.md): `skript` (install.sh), `deb`, `docker` | nur mit `bestaetigt=true` und `trockenlauf=false` |
| `server_finden` | Bonjour/mDNS: `_cinevia._tcp` und `_filmhort._tcp` im lokalen Netz | nein |
| `koppeln_helfen(host, aktion)` | `sudo cinevia-server kopplung` (Code fuer die App), `web-link` (Einmal-Link fuer den Browser), `bestaetigen` | `bestaetigen` gibt ein Geraet frei |
| `status(host)` | wertet `cinevia-server diagnose --json` aus, Probleme zuerst, mit naechstem Schritt | nein |
| `naechste_schritte` | App laden, Ordner pruefen, Server-MCP einbinden (Schnipsel fuer Claude, Codex u. a.) | nein |

Alle Werkzeuge antworten deutsch oder englisch (`sprache: "en"`).

## Umgebungsvariablen

| Variable | Wofuer |
|---|---|
| `CINEVIA_SETUP_SSH` | anderes ssh-Programm (Standard: `ssh` aus dem PATH) |
| `CINEVIA_SETUP_URL` | andere Quelle fuer install.sh und Archive (Standard: neueste Freigabe auf GitHub), nur `art=skript` |

## Sicherheit

- **Jede Aktion mit Rueckfrage.** Jedes Ergebnis endet mit dem Hinweis an den Assistenten, vor dem naechsten Schritt
  zu fragen. `installieren` zeigt ohne `bestaetigt=true` nur den Befehl; Standard ist der Trockenlauf
  (`install.sh --probe`, `apt-get --simulate`, `docker compose config`).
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
npm test          # Vitest, ssh und Bonjour als Attrappe
npm run build     # dist/
npx @modelcontextprotocol/inspector node dist/index.js
```

Aufbau: `src/server.ts` (Werkzeuge registrieren), `src/werkzeuge/*.ts` (je Werkzeug), `src/ssh.ts` (System-ssh,
Pruefung, Fehlertexte). Mehr fuer Agenten: [AGENTS.md](AGENTS.md).

## Lizenz

Apache-2.0, siehe [LICENSE](LICENSE).
