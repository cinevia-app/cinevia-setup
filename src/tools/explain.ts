import { type Language, type MessageKey, confirmFirst, tr } from "../i18n.js";
import { DOCS_INSTALL } from "../constants.js";

export const TOPICS = ["overview", "requirements", "steps", "privacy"] as const;
export type Topic = (typeof TOPICS)[number];

const KEYS: Record<Topic, MessageKey> = {
  overview: "explain.overview",
  requirements: "explain.requirements",
  steps: "explain.steps",
  privacy: "explain.privacy",
};

export function explain(lang: Language = "en", topic?: Topic): string {
  const parts = (topic ? [topic] : TOPICS).map((k) => tr(lang, KEYS[k]));
  return parts.join("\n\n") + `\n\n${tr(lang, "explain.guide", { url: DOCS_INSTALL[lang] })}` +
    confirmFirst(lang, tr(lang, "explain.next"));
}
