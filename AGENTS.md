# AGENTS.md

Guidance for coding agents. Wheresnap is a Chrome and Firefox screenshot extension that adds a bar
with the page title, address and capture time. See [README.md](README.md) for features and
[CONTRIBUTING.md](CONTRIBUTING.md) for contributing.

## Stack

WXT (Manifest V3 for both browsers), TypeScript, Svelte 5, Konva, jsPDF, pnpm. Node 22 or newer.

## Layout

| Path | Holds |
| --- | --- |
| `entrypoints/` | background script, popup, options, result (editor) and history pages |
| `lib/capture/` | visible, area and full-page capture |
| `lib/compose/` | drawing the info bar onto a capture |
| `lib/editor/` | crop, marks and covers |
| `lib/export/` | copy, PNG, JPEG, PDF and file names |
| `lib/store/` | temporary captures and history |
| `lib/ui/` | shared components, styles and design tokens |
| `tests/` | unit tests, `e2e/` (Chromium), `firefox/`, and `pages/` they capture |
| `design/extension.figcraft` | the design |

## Commands

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm build:firefox
pnpm lint
pnpm typecheck
pnpm test                  # unit tests
pnpm test:manifest         # after zip and zip:firefox
pnpm test:e2e              # Chromium, builds first
pnpm test:firefox          # needs Firefox installed
```

While working, run only the tests related to the change, for example
`pnpm test address` or `pnpm build:e2e && pnpm exec playwright test hide`. Run the full suites before
a pull request. The end-to-end tests use port 4321.

## Rules

- **Offline only.** No network requests and no remote code.
- **Permissions** stay `activeTab`, `scripting`, `storage` and `downloads`. `<all_urls>` is added only
  to the test build.
- **Hiding is a privacy promise.** What is covered, or removed from the address, must not reach the
  image, the exports, file names or history.
- **The design is the source of truth for UI.** Change `design/extension.figcraft` first.
- **Tokens:** edit `lib/ui/tokens.json`, then run `node scripts/tokens.mjs`. Don't edit
  `lib/ui/tokens.css` by hand.
- **Test first** for behaviour changes and bug fixes.
- **Both browsers.** A change to capture or the editor needs checking in Chrome and Firefox.
- Checks that need a person are in [docs/firefox-checklist.md](docs/firefox-checklist.md).
