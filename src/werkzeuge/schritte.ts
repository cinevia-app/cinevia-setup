import { type Sprache, rueckfrage, t } from "../sprache.js";
import { APP_STORE, PORT } from "../konstanten.js";

export function naechsteSchritte(sprache: Sprache = "de", host?: string): string {
  const h = host && /^[A-Za-z0-9_.:-]+$/.test(host) ? host : "<rechner>.local";
  const mcp = `https://${h}:${PORT}/mcp`;
  const de = `# Naechste Schritte

## 1. App laden
Cinevia fuer Apple TV, iPhone, iPad und Mac: ${APP_STORE} (Platzhalter, bis die App im Store steht).
App oeffnen, den Server waehlen (er erscheint von selbst im selben Netz), "Koppeln" antippen; den Code zeigt
koppeln_helfen oder https://${h}:${PORT}/web/#/kopplung.

## 2. Ordner pruefen
Im Browser https://${h}:${PORT}/web/ (Verwaltung, Quellen): sind alle Filmordner eingetragen und lesbar? Die Diagnose
(status) nennt Ordner, die der Dienst nicht lesen kann. Der Katalog fuellt sich im Hintergrund.

## 3. Server-MCP einbinden
Nach der Installation bringt der Server selbst einen MCP mit (Diagnose, Fehlerbericht, Steuerung). Token anlegen:
im Browser unter Verwaltung, Tokens (Recht "verwalten"), oder am Server:
\`\`\`sh
sudo -u cinevia cinevia-server token anlegen --daten /var/lib/cinevia --name KI --rechte lesen,verwalten
\`\`\`
Dann einbinden (Token einsetzen; nicht in Dateien ablegen, die andere lesen):`;
  const en = `# Next steps

## 1. Get the app
Cinevia for Apple TV, iPhone, iPad and Mac: ${APP_STORE} (placeholder until the app is listed).
Open the app, pick the server (it appears by itself on the same network), tap "Pair"; koppeln_helfen or
https://${h}:${PORT}/web/#/kopplung shows the code.

## 2. Check folders
In the browser https://${h}:${PORT}/web/ (admin, sources): are all film folders listed and readable? The diagnosis
(status) names folders the service cannot read. The catalogue fills in the background.

## 3. Add the server MCP
After installation the server has its own MCP (diagnosis, bug report, control). Create a token in the browser under
admin, tokens (right "verwalten"), or on the server:
\`\`\`sh
sudo -u cinevia cinevia-server token anlegen --daten /var/lib/cinevia --name KI --rechte lesen,verwalten
\`\`\`
Then add it (insert the token; do not keep it in files others can read):`;
  const schnipsel = `
Claude Code:
\`\`\`sh
claude mcp add --transport http cinevia ${mcp} --header "Authorization: Bearer <token>"
\`\`\`

Claude Desktop (claude_desktop_config.json) / Cursor / VS Code (mcp.json):
\`\`\`json
{
  "mcpServers": {
    "cinevia": {
      "type": "http",
      "url": "${mcp}",
      "headers": { "Authorization": "Bearer <token>" }
    }
  }
}
\`\`\`

Codex (~/.codex/config.toml):
\`\`\`toml
[mcp_servers.cinevia]
url = "${mcp}"
http_headers = { Authorization = "Bearer <token>" }
\`\`\`
${t(sprache,
    "Hinweis: Der Server nutzt ein selbst erzeugtes Zertifikat. Lehnt der Client es ab, das Zertifikat einmal vertrauen (Browser-Export) oder in Node NODE_EXTRA_CA_CERTS setzen.",
    "Note: the server uses a self-generated certificate. If the client rejects it, trust the certificate once (export from the browser) or set NODE_EXTRA_CA_CERTS for Node.")}`;
  return t(sprache, de, en) + "\n" + schnipsel + rueckfrage(sprache, t(sprache, "welchen Assistenten der Nutzer einbinden will", "which assistant the user wants to connect"));
}
