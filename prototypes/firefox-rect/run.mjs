// node prototypes/firefox-rect/run.mjs   (needs scripts/serve.mjs running)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Builder } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

const dir = path.dirname(new URL(import.meta.url).pathname);
const xpi = path.join(mkdtempSync(path.join(tmpdir(), 'proto-')), 'p.zip');
execFileSync('zip', ['-qj', xpi, `${dir}/manifest.json`, `${dir}/background.js`]);
const options = new firefox.Options().addArguments('-headless', '-width=1000', '-height=800');
const driver = await new Builder().forBrowser('firefox').setFirefoxOptions(options).setFirefoxService(new firefox.ServiceBuilder().addArguments('--allow-system-access')).build();
try {
  await driver.installAddon(xpi, true);
  await driver.get('http://localhost:4321/markers.html?n=35');
  await driver.setContext(firefox.Context.CHROME);
  await driver.executeScript(`document.querySelector('#proto_wheresnap_app-browser-action toolbarbutton').click()`);
  await driver.setContext(firefox.Context.CONTENT);
  const out = await driver.wait(() => driver.executeScript('return window.__out'), 30000);
  if (out.url) writeFileSync(path.join(process.argv[2] ?? dir, 'rect.png'), Buffer.from(out.url.split(',')[1], 'base64'));
  console.log(JSON.stringify({ ...out, url: out.url ? `${out.url.length} chars` : undefined }));
} finally {
  await driver.quit();
}
