/** Ausgaben deutsch (Standard) oder englisch. / Output in German (default) or English. */
export type Sprache = "de" | "en";

export function t(sprache: Sprache | undefined, de: string, en: string): string {
  return sprache === "en" ? en : de;
}

/** Werkzeugbeschreibung zweisprachig: erst deutsch, dann englisch. */
export function zweisprachig(de: string, en: string): string {
  return `${de}\n\nEN: ${en}`;
}

/**
 * Hinweis am Ende jedes Ergebnisses: der Assistent fragt den Nutzer, bevor er den naechsten Schritt ausfuehrt.
 * Hint appended to every result: the assistant asks the user before doing the next step.
 */
export function rueckfrage(sprache: Sprache | undefined, naechstes?: string): string {
  const de = "Rueckfrage: Bitte den Nutzer fragen, bevor du den naechsten Schritt ausfuehrst" +
    (naechstes ? ` (${naechstes})` : "") + ". Keine Passwoerter erfragen oder speichern; sudo-Passwoerter tippt der Nutzer selbst im eigenen Terminal.";
  const en = "Confirm first: ask the user before running the next step" +
    (naechstes ? ` (${naechstes})` : "") + ". Never ask for or store passwords; the user types sudo passwords in their own terminal.";
  return `\n\n---\n${t(sprache, de, en)}`;
}
