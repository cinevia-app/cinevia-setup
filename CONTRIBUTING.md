# Contributing to cinevia-setup

Thanks for helping. Issues and pull requests are welcome; questions about Cinevia itself go to the
[Discussions](https://github.com/cinevia-app/cinevia/discussions) of the server repository. Please also read the
[security policy](https://github.com/cinevia-app/.github/blob/main/SECURITY.md) before reporting a vulnerability.

## Language

All code, identifiers, comments, docs and commit messages are English. User-facing texts have an English source
(`src/locales/en.ts`) and a German translation with the same keys (`src/locales/de.ts`); `README.de.md` is the
German README. Compatibility with Cinevia server 1.0 and with the German tool names of cinevia-setup 1.0 lives only in
`src/legacy-v1`. `npm run language-check` checks this in CI.

## Before a pull request

```sh
npm ci
npm run typecheck
npm test
npm run language-check
npm run build
```

Keep the safety rules from [AGENTS.md](AGENTS.md): no passwords, every result ends with the confirm-first note,
changing steps only after approval, validated input, no telemetry.

## License

By contributing you agree that your contribution is licensed under the Apache License 2.0 ([LICENSE](LICENSE)).
