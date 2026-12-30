# Building Wheresnap from source

For add-on reviewers. The shipped JavaScript is bundled and minified by Vite (through WXT).

## Requirements

- Node 22 or newer
- pnpm 10.30.3 (`corepack enable` picks it up from `package.json`)
- macOS or Linux

## Build

```sh
pnpm install --frozen-lockfile
pnpm zip:firefox
```

The add-on is in `.output/firefox-mv3`, and its ZIP in `.output/`.

## Third-party code in the build

| Package | Use |
| --- | --- |
| svelte | the pages |
| konva | the editor's drawing surface |
| jspdf | PDF export |
| wxt | build tool and the `browser` API wrapper |

`wxt.config.ts` makes two changes to jsPDF at build time: its optional `canvg`, `dompurify` and
`html2canvas` features are replaced by an empty module, and an unused CDN address is removed, so the
add-on contains no remote code.

The bundled font is Overpass, under the SIL Open Font License (`public/licences/`).

## Data

Wheresnap sends nothing anywhere. Captures stay in the extension's own storage on the device.
