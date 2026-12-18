import { en } from "./locales/en.js";
import { de } from "./locales/de.js";

/**
 * Answers in English (source language, default) or German. Texts live in src/locales: en.ts is the source,
 * de.ts the complete German translation with the same keys.
 */
export const LANGUAGES = ["en", "de"] as const;
export type Language = (typeof LANGUAGES)[number];
export type MessageKey = keyof typeof en;
export type Vars = Record<string, string | number>;

const TABLES: Record<Language, Record<MessageKey, string>> = { en, de };

/** Looks up a message and fills `{name}` placeholders. Unknown placeholders stay as they are. */
export function tr(lang: Language | undefined, key: MessageKey, vars: Vars = {}): string {
  const text = TABLES[lang ?? "en"][key];
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/**
 * Note appended to every result: the assistant asks the user before running the next step.
 * Every tool result ends with it (checked for all tools in test/server.test.ts).
 */
export function confirmFirst(lang: Language | undefined, next?: string): string {
  return `\n\n---\n${tr(lang, "confirm.text", { next: next ? ` (${next})` : "" })}`;
}
