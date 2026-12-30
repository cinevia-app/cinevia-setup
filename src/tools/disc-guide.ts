import { type Language, type MessageKey, confirmFirst, tr } from "../i18n.js";
import { DISCS_DOCS, DISCS_REPO } from "../constants.js";

export const DISCS = ["overview", "dvd", "bluray", "uhd", "hddvd", "series", "problems"] as const;
export type Disc = (typeof DISCS)[number];

const KEYS: Record<Disc, MessageKey> = {
  overview: "discs.overview",
  dvd: "discs.dvd",
  bluray: "discs.bluray",
  uhd: "discs.uhd",
  hddvd: "discs.hddvd",
  series: "discs.series",
  problems: "discs.problems",
};

/** How a disc becomes a file Cinevia plays: short answer here, the whole chapter in cinevia-sichern. */
export function discGuide(lang: Language = "en", disc: Disc = "overview"): string {
  return tr(lang, KEYS[disc], { repo: DISCS_REPO, docs: DISCS_DOCS }) + confirmFirst(lang, tr(lang, "discs.next"));
}
