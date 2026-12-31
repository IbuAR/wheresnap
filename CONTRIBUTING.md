# Contributing

Bug reports and pull requests are welcome. For a larger change, open an issue first.

## Setup

```sh
pnpm install --frozen-lockfile
pnpm dev             # Chrome
pnpm dev:firefox     # Firefox
```

## Before opening a pull request

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium   # once
pnpm test:e2e
```

`pnpm test:e2e:quick` skips the slowest capture tests, for use while you work.
`pnpm test:firefox` runs the Firefox tests. Checks that need a person are in
[docs/firefox-checklist.md](docs/firefox-checklist.md).

- Add a test for behaviour you change.
- Keep the extension offline: no remote code and no network requests.
- Explain any new permission in the pull request.

Contributions are licensed under the [MIT License](LICENSE).
