import { type Ausfuehrer, type Ziel, EingabeFehler, befehlFuerNutzer, erklaereFehler, kuerzen, pruefeZiel, sq, sshZiel, sudoBrauchtPasswort } from "../ssh.js";
import { type Sprache, rueckfrage, t } from "../sprache.js";
import { COMPOSE_URL, PORT, RELEASE_API, freigabeQuelle } from "../konstanten.js";

export type Art = "skript" | "deb" | "docker";

export interface InstallAuftrag {
  ziel: Ziel;
  art: Art;
  filmordner?: string;
  trockenlauf: boolean;
  bestaetigt: boolean;
  port?: number;
}

export interface Plan {
  /** Der Befehl, der auf dem Zielrechner laeuft (eine POSIX-Shell-Zeile). */
  befehl: string;
  /** Schritte zum Lesen fuer den Nutzer. */
  schritte: string[];
}

export function pruefeOrdner(o: string | undefined): string | undefined {
  if (o === undefined || o.trim() === "") return undefined;
  const s = o.trim();
  if (!s.startsWith("/") || /[\0\n\r]/.test(s)) throw new EingabeFehler(`Filmordner muss ein absoluter Pfad sein / film folder must be an absolute path: ${JSON.stringify(o)}`);
  return s;
}

/**
 * Die offiziellen Wege aus docs/installation.md des Server-Repos, als Befehl fuer den Zielrechner.
 * Trockenlauf: install.sh --probe, apt-get --simulate, docker compose config. Nichts wird veraendert.
 */
export function plane(a: Omit<InstallAuftrag, "ziel" | "bestaetigt">, env: NodeJS.ProcessEnv = process.env): Plan {
  const quelle = freigabeQuelle(env);
  const installSh = `${quelle.basis}/install.sh`;
  const ordner = pruefeOrdner(a.filmordner);
  const port = a.port ?? PORT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new EingabeFehler(`Port ${port} ungueltig`);
  switch (a.art) {
    case "skript": {
      const opt = ["--ohne-fragen", "--kopplung", "0"];
      if (quelle.eigen) opt.push("--url", sq(quelle.basis));
      if (ordner) opt.push("--quelle", sq(ordner));
      if (port !== PORT) opt.push("--port", String(port));
      if (a.trockenlauf) opt.push("--probe");
      const sudo = a.trockenlauf ? "" : "sudo -n ";
      return {
        befehl: `t=$(mktemp) && curl -fsSL -o "$t" ${sq(installSh)} && ${sudo}bash "$t" ${opt.join(" ")}; s=$?; rm -f "$t"; exit $s`,
        schritte: [
          `install.sh laden: ${installSh}`,
          `${a.trockenlauf ? "Probelauf" : "mit sudo ausfuehren"}: install.sh ${opt.join(" ")}`,
          "install.sh prueft das System, laedt das Archiv, prueft es gegen SHA256SUMS und richtet den Dienst cinevia-server ein.",
        ],
      };
    }
    case "deb": {
      if (quelle.eigen) throw new EingabeFehler("Mit CINEVIA_SETUP_URL nur art=skript / with CINEVIA_SETUP_URL only art=skript");
      const holen = `a=$(dpkg --print-architecture) && u=$(curl -fsSL ${RELEASE_API} | grep -o "https://[^\\"]*cinevia_[^\\"]*_$a\\.deb" | head -1) && ` +
        `[ -n "$u" ] || { echo "kein Debian-Paket fuer $a gefunden" >&2; exit 1; }; d=$(mktemp -d) && curl -fsSL -o "$d/cinevia.deb" "$u"`;
      const apt = a.trockenlauf ? `apt-get install --simulate "$d/cinevia.deb"` : `sudo -n apt-get install -y "$d/cinevia.deb"`;
      return {
        befehl: `${holen} && ${apt}; s=$?; rm -rf "$d"; exit $s`,
        schritte: [
          "Architektur bestimmen (dpkg --print-architecture), passendes cinevia_<version>_<arch>.deb der neuesten Freigabe laden",
          a.trockenlauf ? "apt-get install --simulate (zeigt nur, was geschaehe)" : "sudo apt-get install -y ./cinevia_<version>_<arch>.deb",
          "Das Paket fragt nichts und haengt keine Platten ein; die Filmordner waehlst du danach im Browser." +
            (ordner ? ` (Der angegebene Ordner ${ordner} wird dort gewaehlt.)` : ""),
        ],
      };
    }
    case "docker": {
      if (!ordner) throw new EingabeFehler("Docker braucht den Filmordner (filmordner=/srv/filme) / Docker needs the film folder");
      const ord = `mkdir -p "$HOME/cinevia" && cd "$HOME/cinevia" && curl -fsSLO ${COMPOSE_URL}`;
      const lauf = a.trockenlauf
        ? `FILME=${sq(ordner)} docker compose -f compose.beispiel.yml config --quiet && echo "compose.beispiel.yml ist gueltig (Trockenlauf)"`
        : `FILME=${sq(ordner)} docker compose -f compose.beispiel.yml up -d`;
      return {
        befehl: `${ord} && ${lauf}`,
        schritte: [
          `Ordner ~/cinevia anlegen und compose.beispiel.yml laden: ${COMPOSE_URL}`,
          a.trockenlauf ? "docker compose config (prueft nur)" : `FILME=${ordner} docker compose -f compose.beispiel.yml up -d`,
          "Image ghcr.io/cinevia-app/cinevia-server, Filme nur lesend unter /filme. Bonjour nur mit network_mode: host; sonst Adresse in der App eingeben.",
        ],
      };
    }
  }
}

export async function installieren(ssh: Ausfuehrer, auftrag: InstallAuftrag, sprache: Sprache = "de"): Promise<string> {
  const ziel = pruefeZiel(auftrag.ziel);
  const plan = plane(auftrag);
  const nutzerBefehl = befehlFuerNutzer(ziel, plan.befehl);
  const kopf = [
    t(sprache, `Installation von Cinevia auf ${sshZiel(ziel)}, Weg: ${auftrag.art}${auftrag.trockenlauf ? " (Trockenlauf)" : ""}`,
      `Installing Cinevia on ${sshZiel(ziel)}, method: ${auftrag.art}${auftrag.trockenlauf ? " (dry run)" : ""}`),
    "",
    ...plan.schritte.map((s, i) => `${i + 1}. ${s}`),
    "",
    t(sprache, "Befehl auf dem Zielrechner:", "Command on the target machine:"),
    "```sh",
    plan.befehl,
    "```",
  ];
  if (!auftrag.bestaetigt) {
    return [...kopf, "",
      t(sprache, "Noch nichts ausgefuehrt. Zeige dem Nutzer den Befehl; erst nach seiner Zustimmung erneut mit bestaetigt=true aufrufen (zuerst mit trockenlauf=true).",
        "Nothing executed yet. Show the command to the user; only after their OK call again with bestaetigt=true (dry run first)."),
    ].join("\n") + rueckfrage(sprache, t(sprache, "Zustimmung zum gezeigten Befehl", "approval of the command shown"));
  }
  const a = await ssh.ausfuehren(ziel, plan.befehl, { zeitlimitMs: auftrag.trockenlauf ? 180_000 : 900_000 });
  const ausgabe = kuerzen([a.stdout, a.stderr].filter((s) => s.trim()).join("\n"));
  const teile = [...kopf, "", t(sprache, `Ausgefuehrt, Rueckgabewert ${a.code}:`, `Executed, exit code ${a.code}:`), "```", ausgabe || "(keine Ausgabe)", "```"];
  if (sudoBrauchtPasswort(a)) {
    teile.push("", t(sprache,
      "sudo braucht ein Passwort, das dieser Assistent nicht kennt und nicht erfragt. Der Nutzer fuehrt die Installation selbst im Terminal aus:",
      "sudo needs a password, which this assistant neither knows nor asks for. The user runs the installation in their own terminal:"),
    "```sh", nutzerBefehl, "```");
  } else if (a.code !== 0) {
    const grund = erklaereFehler(a, sprache === "en");
    if (grund) teile.push("", grund);
    teile.push("", t(sprache, "Nicht gelungen. Hilfe: docs/installation.md, Abschnitt \"Wenn etwas nicht geht\".", "Did not succeed. Help: docs/installation.md, section \"Wenn etwas nicht geht\"."));
  } else if (auftrag.trockenlauf) {
    teile.push("", t(sprache, "Trockenlauf gelungen, nichts geaendert. Fuer die echte Installation erneut mit trockenlauf=false und bestaetigt=true aufrufen.",
      "Dry run succeeded, nothing changed. For the real installation call again with trockenlauf=false and bestaetigt=true."));
  } else {
    teile.push("", t(sprache, `Installiert. Weiter: im Browser https://${ziel.host}:${auftrag.port ?? PORT}/web/ oeffnen (Zertifikatswarnung einmal bestaetigen), Zugang anlegen, Ordner waehlen; dann koppeln_helfen.`,
      `Installed. Next: open https://${ziel.host}:${auftrag.port ?? PORT}/web/ in a browser (accept the certificate warning once), create the login, choose folders; then koppeln_helfen.`));
  }
  const weiter = auftrag.trockenlauf ? t(sprache, "echte Installation", "real installation") : t(sprache, "Browser-Einrichtung, dann koppeln_helfen", "browser setup, then koppeln_helfen");
  return teile.join("\n") + rueckfrage(sprache, weiter);
}
