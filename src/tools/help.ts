import { type Language, confirmFirst, tr } from "../i18n.js";
import { type Entry, entry, inSection, knowledge, render } from "../help/knowledge.js";
import { search } from "../help/search.js";

const line = (e: Entry, lang: Language) => `- ${e.id}: ${e[lang].title}`;

function list(lang: Language, only?: string): string {
  return Object.entries(knowledge.sections).filter(([s]) => !only || s === only)
    .map(([s, name]) => `**${name[lang]}** (${s})\n${inSection(s).map((e) => line(e, lang)).join("\n")}`).join("\n\n");
}

/** Answers a question from the shared Cinevia help, or shows one topic, a section or the list. */
export function help(lang: Language = "en", question?: string, topic?: string): string {
  let body: string;
  const one = topic ? entry(topic) : undefined;
  if (one) body = render(one, lang);
  else if (topic && topic in knowledge.sections) body = list(lang, topic);
  else if (!question && !topic) body = list(lang);
  else {
    const asked = question ?? topic!.replace(/[-_]/g, " ");
    const hits = [search(asked, lang, 6), search(asked, lang === "de" ? "en" : "de", 6)]
      .sort((a, b) => (b[0]?.coverage ?? 0) - (a[0]?.coverage ?? 0))[0]!;
    const best = hits[0];
    if (!best || best.coverage < 0.25) return tr(lang, "help.none") + confirmFirst(lang);
    const near = hits.filter((h, i) => i < 3 && h.score >= best.score * 0.55), rest = hits.filter((h) => !near.includes(h)).slice(0, 4);
    body = [...(best.coverage < 0.5 ? [tr(lang, "help.unsure")] : []), ...near.map((h) => render(h.entry, lang)),
      ...(rest.length ? [`${tr(lang, "help.more")}\n${rest.map((h) => line(h.entry, lang)).join("\n")}`] : [])].join("\n\n");
  }
  return body + confirmFirst(lang);
}
