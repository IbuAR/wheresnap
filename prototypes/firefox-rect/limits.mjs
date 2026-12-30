// Largest canvas that still encodes, in Chromium and Firefox.
import { chromium } from '@playwright/test';
import { Builder } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

const probe = `
  const ok = async (w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (!x) return false;
    x.fillStyle = '#f00'; x.fillRect(0, h - 1, 1, 1);
    if (x.getImageData(0, h - 1, 1, 1).data[0] !== 255) return false;
    return !!(await new Promise((r) => c.toBlob(r)));
  };
  return (async () => { const out = [];
    for (const [w, h] of [[2560, 30000], [2560, 32767], [1280, 32768], [3840, 30000], [5120, 30000]]) out.push([w, h, await ok(w, h)]);
    return out; })();`;

const b = await chromium.launch({ channel: 'chromium' });
const p = await b.newPage();
console.log('chromium', JSON.stringify(await p.evaluate(`(() => {${probe}})()`)));
await b.close();
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(new firefox.Options().addArguments('-headless')).build();
await d.get('data:text/html,x');
console.log('firefox', JSON.stringify(await d.executeScript(probe)));
await d.quit();
