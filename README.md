# Wheresnap

Screenshots that say where they came from.

Wheresnap is a browser extension for Chrome and Firefox. It captures a page and adds an info bar with
the page title, address and capture time.

## Features

- Capture the visible area (`Alt+Shift+1`), a selected area (`Alt+Shift+2`) or the full page (`Alt+Shift+3`)
- Info bar with title, address and local or UTC time, at the top or bottom, light or dark
- Optionally drop the query string from the address
- Crop, add arrows, text and highlights, and hide details with a solid or pixelated cover
- Copy, or download as PNG, JPEG or PDF (one long page or split into A4)
- SHA-256 fingerprint of each downloaded file
- Optional local history, off by default

## Privacy

Wheresnap sends nothing anywhere. Captures and settings stay in the extension's own storage on your
device, and it asks only for `activeTab`, `scripting`, `storage` and `downloads`.

## Install from source

You need Node 22 or newer and pnpm (`corepack enable`). Chrome 121+ or Firefox 127+.

```sh
pnpm install --frozen-lockfile
pnpm build            # Chrome
pnpm build:firefox    # Firefox
```

- **Chrome:** open `chrome://extensions`, turn on Developer mode, choose *Load unpacked* and select `.output/chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on* and select `.output/firefox-mv3/manifest.json`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The bundled Overpass font is under the
[SIL Open Font License](public/licences/Overpass-OFL.txt).
