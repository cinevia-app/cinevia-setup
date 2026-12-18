import { type Language, confirmFirst, tr } from "../i18n.js";
import { APP_STORE, PORT } from "../constants.js";
import { CURRENT } from "../server-cli.js";
import { LEGACY_V1 } from "../legacy-v1/index.js";

export function nextSteps(lang: Language = "en", host?: string): string {
  const h = host && /^[A-Za-z0-9_.:-]+$/.test(host) ? host : tr(lang, "next.hostPlaceholder");
  const mcp = `https://${h}:${PORT}/mcp`;
  const head = tr(lang, "next.body", {
    appStore: APP_STORE,
    web: `https://${h}:${PORT}/web/`,
    tokenCommand: `sudo -u cinevia cinevia-server ${CURRENT.tokenCreate}`,
    legacyTokenCommand: `sudo -u cinevia cinevia-server ${LEGACY_V1.tokenCreate}`,
  });
  const snippets = `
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
${tr(lang, "next.certificate")}`;
  return head + "\n" + snippets + confirmFirst(lang, tr(lang, "next.next"));
}
