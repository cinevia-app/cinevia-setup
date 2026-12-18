import type { CommandOutput, Runner, Target } from "../src/ssh.js";

/** Fake ssh: records every command and answers with the first matching rule. */
export class FakeSsh implements Runner {
  calls: Array<{ target: Target; command: string }> = [];
  constructor(private rules: Array<[RegExp, Partial<CommandOutput>]> = []) {}
  async run(target: Target, command: string): Promise<CommandOutput> {
    this.calls.push({ target, command });
    const r = this.rules.find(([m]) => m.test(command));
    return { code: 0, stdout: "", stderr: "", ...(r ? r[1] : {}) };
  }
}

/** Output of the check script on a Raspberry Pi 5 with a 64-bit OS, nothing installed. */
export const PI5 = `kernel=Linux
arch=aarch64
os=Debian GNU/Linux 12 (bookworm)
os_id=debian
hostname=raspberrypi
memory_kb=8245000
free_usr_local_mb=50000
free_var_lib_mb=50000
systemd=252
systemd_running=yes
cinevia_binary=
cinevia_service=inactive
cinevia_data=no
legacy_binary=
legacy_service=inactive
legacy_data=no
port_8443=
docker=
ffmpeg=/usr/bin/ffmpeg
curl=/usr/bin/curl
dpkg=/usr/bin/dpkg
sudo_nopasswd=yes
disks=/media/films 
`;

// Shape of `cinevia-server diagnose --json` (server repository, Diagnosis; sorted keys, snake_case)
export const DIAGNOSIS = JSON.stringify({
  points: [
    { area: "system", name: "system", state: "ok", text: "Debian 12" },
    { area: "folders", name: "source_1", state: "problem", text: "/srv/films not readable", next_step: "Grant access (docs/operation.md, disks)" },
    { area: "service", name: "pairing", state: "hint", text: "a device is waiting to pair: Living room", next_step: "sudo cinevia-server pairing" },
  ],
  hints: 1, problems: 1, system: "Debian GNU/Linux 12, aarch64", time: "2026-12-17T10:01:00Z", version: "1.1.0",
  warnings: ["2026-12-17T10:00:00Z warning source /srv/films not readable"],
});
