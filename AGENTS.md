# AGENTS.md - cinevia-setup

Notes for AI agents working on this repository (and for assistants that use the server).

## What this is
Local MCP server (stdio, Node/TypeScript, `@modelcontextprotocol/sdk`) to install and set up Cinevia. The Cinevia
server lives in https://github.com/cinevia-app/cinevia; its `docs/installation.md` is the source for all install
methods. When something changes there (install.sh options, output of `cinevia-server pairing`, fields of
`diagnose --json`, API paths), update `src/server-cli.ts` (current names) and the examples in `test/`. Names of
server 1.0 stay in `src/legacy-v1`.

## Commands
```sh
npm install
npm run typecheck       # src and test
npm test                # Vitest, no network, no real machine
npm run language-check  # English only, see below
npm run build           # dist/, entry dist/index.js
```

## Rules
- **All code, identifiers, comments, docs and commit messages are English.** German is allowed only in the German
  translation (`src/locales/de.ts`, `README.de.md`, `*.de.md`) and in the wire-compat module `src/legacy-v1` (with its
  tests in `test/legacy-v1`). `npm run language-check` (also in CI) enforces this; allowed files are listed in
  `scripts/language-check/allow.txt`.
- **Never passwords**: never ask for, accept or store them. ssh with `BatchMode=yes`, sudo only as `sudo -n`; if sudo
  needs a password, the tool prints the command for the user's own terminal.
- **Every result ends with `confirmFirst(...)`** (src/i18n.ts). New tools too; `test/server.test.ts` checks it for all.
- **Changing steps only with `confirmed=true`**, the default is a dry run. Show commands in the result before running.
- **Validate input** before it goes into a shell line: `validateTarget`, `validateFolder`, `sq()` for quoting.
- **No telemetry**, no network connections except ssh to the named machine and mDNS on the local network.
- Texts for users: key in `src/locales/en.ts` (source) and the same key in `src/locales/de.ts`; `tr(language, key, vars)`.
  Tool names, arguments and descriptions are English.
- Compatibility with server 1.0 and with clients of cinevia-setup 1.0 (hidden German tool aliases) only in
  `src/legacy-v1`, marked "wire-compat ..., remove after 2.0.0".
- Tests with fakes (`test/fakes.ts`), never against real machines in `npm test`.
- Keep the version number the same in three places: `package.json`, `server.json` (twice), `src/constants.ts`.
- Do not publish anything (`npm publish`, registry) without the owner's go-ahead.

## For assistants using the server
Order: `explain` -> `check_machine` -> `install` (show plan, approval, dry run, approval, real) -> browser setup by
the user -> `find_servers` -> `pair_device` -> `status` -> `next_steps`. Questions about discs at any time:
`disc_guide`. Approve devices (`action=confirm`) only if the
user knows them. Pass `language=de` for German answers.
