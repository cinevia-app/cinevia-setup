import type { Ausfuehrer, Ausgabe, Ziel } from "../src/ssh.js";

/** ssh-Attrappe: merkt sich jeden Befehl und antwortet nach der ersten passenden Regel. */
export class SshAttrappe implements Ausfuehrer {
  aufrufe: Array<{ ziel: Ziel; befehl: string }> = [];
  constructor(private regeln: Array<[RegExp, Partial<Ausgabe>]> = []) {}
  async ausfuehren(ziel: Ziel, befehl: string): Promise<Ausgabe> {
    this.aufrufe.push({ ziel, befehl });
    const r = this.regeln.find(([m]) => m.test(befehl));
    return { code: 0, stdout: "", stderr: "", ...(r ? r[1] : {}) };
  }
}

export const PI5 = `kernel=Linux
arch=aarch64
os=Debian GNU/Linux 12 (bookworm)
os_id=debian
rechnername=raspberrypi
speicher_kb=8245000
frei_usr_local_mb=50000
frei_var_lib_mb=50000
systemd=252
systemd_laeuft=ja
cinevia_programm=
filmhort_programm=
cinevia_dienst=inactive
filmhort_dienst=inactive
cinevia_daten=nein
filmhort_daten=nein
port_8443=
docker=
ffmpeg=/usr/bin/ffmpeg
curl=/usr/bin/curl
dpkg=/usr/bin/dpkg
sudo_ohne_passwort=ja
platten=/media/filme 
`;
