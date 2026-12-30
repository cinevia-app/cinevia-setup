import { type Language, type MessageKey, confirmFirst, tr } from "../i18n.js";
import { APP_STORE, DOCS_INSTALL, DOCS_REMOTE } from "../constants.js";

export const TOPICS = ["overview", "requirements", "steps", "apps", "remote_access", "privacy"] as const;
/** Without a topic: what somebody needs before installing. */
const INTRODUCTION: readonly Topic[] = ["overview", "requirements", "steps", "privacy"];
export type Topic = (typeof TOPICS)[number];

const KEYS: Record<Topic, MessageKey> = {
  overview: "explain.overview",
  requirements: "explain.requirements",
  steps: "explain.steps",
  apps: "explain.apps",
  remote_access: "explain.remoteAccess",
  privacy: "explain.privacy",
};

export function explain(lang: Language = "en", topic?: Topic): string {
  const parts = (topic ? [topic] : INTRODUCTION).map((k) => tr(lang, KEYS[k], { appStore: APP_STORE, url: DOCS_REMOTE[lang] }));
  return parts.join("\n\n") + `\n\n${tr(lang, "explain.guide", { url: DOCS_INSTALL[lang] })}` +
    confirmFirst(lang, tr(lang, "explain.next"));
}
