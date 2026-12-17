# AGENTS.md - cinevia-setup

Hinweise fuer KI-Agenten, die an diesem Repo arbeiten (und fuer Assistenten, die den Server nutzen).

## Was das ist
Lokaler MCP-Server (stdio, Node/TypeScript, `@modelcontextprotocol/sdk`) fuer Installation und Ersteinrichtung von
Cinevia. Der eigentliche Server liegt in https://github.com/cinevia-app/cinevia; dessen `docs/installation.md` ist die
Quelle fuer alle Installationswege. Aendert sich dort etwas (Optionen von install.sh, Ausgabe von `cinevia-server
kopplung`, Felder von `diagnose --json`), hier nachziehen: `src/werkzeuge/installieren.ts`, `koppeln.ts`, `status.ts`
und die Beispiele in `test/`.

## Befehle
```sh
npm install
npm run typecheck   # src und test
npm test            # Vitest, ohne Netz und ohne echten Rechner
npm run build       # dist/, Einstieg dist/index.js
```

## Regeln
- **Nie Passwoerter** erfragen, entgegennehmen oder speichern. ssh mit `BatchMode=yes`, sudo nur als `sudo -n`; braucht
  sudo ein Passwort, gibt das Werkzeug den Befehl fuer das Terminal des Nutzers aus.
- **Jedes Ergebnis endet mit `rueckfrage(...)`** (src/sprache.ts). Neue Werkzeuge ebenso; der Test in
  `test/server.test.ts` prueft das fuer alle.
- **Veraendernde Schritte nur mit `bestaetigt=true`**, Standard ist Trockenlauf. Befehle vor der Ausfuehrung im
  Ergebnis zeigen.
- **Eingaben pruefen**, bevor sie in eine Shell-Zeile gehen: `pruefeZiel`, `pruefeOrdner`, `sq()` zum Quoten.
- **Keine Telemetrie**, keine Netzverbindungen ausser ssh zum genannten Rechner und mDNS im lokalen Netz.
- Texte deutsch und englisch (`t(sprache, de, en)`), Werkzeugbeschreibungen mit `zweisprachig()`.
- Tests mit Attrappen (`test/attrappe.ts`), nie gegen echte Rechner in `npm test`.
- Versionsnummer an drei Stellen gleich halten: `package.json`, `server.json` (zweimal), `src/konstanten.ts`.
- Nichts veroeffentlichen (`npm publish`, Registry) ohne Auftrag des Owners.

## Fuer Assistenten, die den Server nutzen
Reihenfolge: `erklaeren` -> `rechner_pruefen` -> `installieren` (Plan zeigen, Zustimmung, Trockenlauf, Zustimmung,
echt) -> Browser-Einrichtung durch den Nutzer -> `server_finden` -> `koppeln_helfen` -> `status` ->
`naechste_schritte`. Geraete nur freigeben (`aktion=bestaetigen`), wenn der Nutzer sie kennt.
