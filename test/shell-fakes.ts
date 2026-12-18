import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

/**
 * A folder with fake programs (cinevia-server, sudo, curl) for running the real shell commands of the tools
 * locally: every call is logged to calls.log, sudo -n just runs the rest.
 */
export function fakeBin(programs: Record<string, string>): { dir: string; run: (command: string) => { stdout: string; calls: string[] } } {
  const dir = mkdtempSync(join(tmpdir(), "cinevia-setup-bin-"));
  const log = join(dir, "calls.log");
  const all: Record<string, string> = { sudo: `[ "$1" = -n ] && shift\nexec "$@"`, ...programs };
  for (const [name, body] of Object.entries(all)) {
    const f = join(dir, name);
    writeFileSync(f, `#!/bin/sh\necho "${name} $*" >> "${log}"\n${body}\n`);
    chmodSync(f, 0o755);
  }
  return {
    dir,
    run(command: string) {
      writeFileSync(log, "");
      const r = spawnSync("/bin/sh", ["-c", command], { env: { PATH: `${dir}:/usr/bin:/bin` } });
      const calls = spawnSync("/bin/cat", [log]).stdout.toString().split("\n").filter(Boolean);
      return { stdout: r.stdout.toString(), calls };
    },
  };
}
