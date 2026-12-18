/**
 * Hidden German tool names of cinevia-setup 1.0, so existing clients and saved prompts keep working. They are not
 * listed in tools/list; a call is rewritten to the English tool with English argument names and values before the
 * MCP server sees it. Calls without a language keep the old default answer language (German).
 * wire-compat for cinevia-setup 1.0 clients, remove after 2.0.0.
 */
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import type { JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";

interface Alias {
  tool: string;
  args: Record<string, string>;
  values?: Record<string, Record<string, string>>;
}

const LANGUAGE = { sprache: "language" };

// wire-compat for cinevia-setup 1.0 clients, remove after 2.0.0.
export const LEGACY_TOOL_ALIASES: Record<string, Alias> = {
  erklaeren: {
    tool: "explain", args: { ...LANGUAGE, thema: "topic" },
    values: { topic: { ueberblick: "overview", voraussetzungen: "requirements", ablauf: "steps", datenschutz: "privacy" } },
  },
  rechner_pruefen: { tool: "check_machine", args: LANGUAGE },
  installieren: {
    tool: "install", args: { ...LANGUAGE, filmordner: "film_folder", art: "method", trockenlauf: "dry_run", bestaetigt: "confirmed" },
    values: { method: { skript: "script" } },
  },
  server_finden: { tool: "find_servers", args: { ...LANGUAGE, sekunden: "seconds" } },
  koppeln_helfen: {
    tool: "pair_device", args: { ...LANGUAGE, aktion: "action" },
    values: { action: { zeigen: "show", warten: "wait", bestaetigen: "confirm" } },
  },
  // Same name in both versions; only the argument was German.
  status: { tool: "status", args: LANGUAGE },
  naechste_schritte: { tool: "next_steps", args: LANGUAGE },
};

/** Rewrites a tools/call of a German alias (or with German arguments) to the English tool. Other messages pass. */
export function translateLegacyCall(message: JSONRPCMessage): JSONRPCMessage {
  if (!("method" in message) || message.method !== "tools/call" || !("id" in message)) return message;
  const params = (message.params ?? {}) as { name?: unknown; arguments?: Record<string, unknown> };
  const alias = typeof params.name === "string" ? LEGACY_TOOL_ALIASES[params.name] : undefined;
  if (!alias) return message;
  const input = params.arguments ?? {};
  if (alias.tool === params.name && !Object.keys(input).some((k) => k in alias.args)) return message;
  const args: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    const name = alias.args[k] ?? k;
    const mapped = typeof v === "string" ? alias.values?.[name]?.[v] : undefined;
    args[name] = mapped ?? v;
  }
  if (alias.tool !== params.name && args.language === undefined) args.language = "de";
  return { ...message, params: { ...params, name: alias.tool, arguments: args } } as JSONRPCMessage;
}

/** Wraps a transport so that incoming legacy tool calls are translated; everything else is passed through. */
export function withLegacyToolAliases(inner: Transport): Transport {
  const outer: Transport = {
    start: () => inner.start(),
    send: (message, options) => inner.send(message, options),
    close: () => inner.close(),
    get sessionId() { return inner.sessionId; },
  };
  if (inner.setProtocolVersion) outer.setProtocolVersion = (v) => inner.setProtocolVersion!(v);
  inner.onmessage = (message, extra) => outer.onmessage?.(translateLegacyCall(message), extra);
  inner.onclose = () => outer.onclose?.();
  inner.onerror = (e) => outer.onerror?.(e);
  return outer;
}
