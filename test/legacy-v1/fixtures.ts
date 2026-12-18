/**
 * Recorded output of Cinevia server 1.0 (German command line and API v1), byte for byte.
 * wire-compat for server 1.0 / app build 18, remove after 2.0.0.
 */

// `sudo cinevia-server kopplung` (server 1.0, Kopplung+Befehl.swift)
export const PAIRING_V1 = `2 Geraete moechten sich koppeln:

  "Wohnzimmer" (Fernseher, tvOS 26.2)
    Code:     381 204
    Kennung:  K7-XQ  (zeigt das Geraet eine Kennung, muss sie gleich sein)
    Gueltig:  noch 4 Minuten

  "iPhone" (Telefon)
    Code:     902 117
    Gueltig:  noch 45 Sekunden, schon freigegeben

So geht es weiter:
  - den Code am Geraet eingeben, oder
  - hier freigeben (das Geraet koppelt sich dann selbst):
      sudo cinevia-server kopplung bestaetigen 381204
Ein unbekanntes Geraet? Nichts tun, die Anfrage verfaellt nach 5 Minuten.`;

export const NONE_WAITING_V1 = "Gerade wartet kein Geraet auf die Kopplung.\n";

// `sudo cinevia-server web-link` (server 1.0)
export const WEB_LINK_V1 = `Diesen Link im Browser oeffnen (gilt 15 Minuten und nur einmal):

  https://192.168.1.20:8443/web/#/anmelden/abc123XYZ

Geht er nicht, einer von diesen:
  https://raspberrypi.local:8443/web/#/anmelden/abc123XYZ`;

// `cinevia-server diagnose --json` (server 1.0, Diagnose.Ergebnis; sorted keys)
export const DIAGNOSIS_V1 = JSON.stringify({
  hinweise: 1, probleme: 1, system: "Debian GNU/Linux 12, aarch64", version: "1.0.0", warnungen: ["2026-12-17T10:00:00Z warning Quelle /srv/filme nicht lesbar"],
  zeit: "2026-12-17T10:01:00Z",
  punkte: [
    { bereich: "system", name: "system", stand: "ok", text: "Debian 12" },
    { bereich: "ordner", name: "quelle_1", stand: "problem", text: "/srv/filme nicht lesbar", naechster_schritt: "Rechte geben (docs/betrieb.md, Platten)" },
    { bereich: "dienst", name: "kopplung", stand: "hinweis", text: "ein Geraet wartet auf die Kopplung: Wohnzimmer", naechsterSchritt: "sudo cinevia-server kopplung" },
  ],
});

// `GET /api/v1/gesundheit` (server 1.0)
export const HEALTH_V1 = `{"status":"eingeschraenkt","version":"1.0.0","laufzeit_sekunden":120,"katalog_bereit":true,"einrichtung":"offen","gruende":["platz_knapp"]}`;

// bash under a German system locale
export const NOT_FOUND_DE = "bash: Zeile 1: cinevia-server: Befehl nicht gefunden";
