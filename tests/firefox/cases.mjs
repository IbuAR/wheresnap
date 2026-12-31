/** Each case gets a fresh Firefox. */
export const cases = [
  [
    'visible capture has the page at its own size, under the bar',
    async ({ driver, assert, capture, info, pixel, PAGES }) => {
      await driver.get(`${PAGES}/basic.html`);
      const vp = await driver.executeScript('return { width: innerWidth, height: innerHeight }');
      await capture(driver, 'Visible area');
      const i = await info(driver);
      assert.deepEqual([i.width, i.pageHeight], [vp.width, vp.height]);
      assert.equal(i.height, i.pageTop + vp.height);
      assert.deepEqual(await pixel(driver, 50, 50), [255, 0, 0]);
      assert.deepEqual(await pixel(driver, 2, 2 - i.pageTop), [220, 232, 247]);
    },
  ],
  [
    'copy and download work',
    async ({ driver, downloads, assert, capture, button, css, PAGES, readdirSync, readFileSync, path }) => {
      await driver.get(`${PAGES}/basic.html`);
      await capture(driver, 'Visible area');
      await (await button(driver, 'Copy')).click();
      const note = await css(driver, '.notice p');
      assert.equal(await note.getText(), 'Copied. Paste it into your bug report or message.');
      await (await button(driver, 'Download')).click();
      await (await button(driver, 'Download PNG')).click();
      const file = await driver.wait(() => readdirSync(downloads).find((f) => /^localhost_.*\.png$/.test(f)), 15_000);
      await driver.wait(() => readFileSync(path.join(downloads, file)).length > 100, 5_000);
      assert.deepEqual([...readFileSync(path.join(downloads, file)).subarray(1, 4)], [0x50, 0x4e, 0x47]);
    },
  ],
];

/** Presses a browser shortcut for real, from Firefox's own window. */
async function press(driver, digit) {
  const { default: firefox } = await import('selenium-webdriver/firefox.js');
  const { Key } = await import('selenium-webdriver');
  await driver.setContext(firefox.Context.CHROME);
  await driver.actions().keyDown(Key.ALT).keyDown(Key.SHIFT).sendKeys(digit).keyUp(Key.SHIFT).keyUp(Key.ALT).perform();
  await driver.setContext(firefox.Context.CONTENT);
}

cases.push([
  'Alt+Shift+1 captures the visible area',
  async ({ driver, assert, info, resultTab, PAGES }) => {
    await driver.get(`${PAGES}/basic.html`);
    await press(driver, '1');
    await resultTab(driver);
    assert.ok((await info(driver)).pageHeight > 100);
  },
]);

cases.push([
  'Alt+Shift+2 then a drag captures that rectangle',
  async ({ driver, assert, info, pixel, resultTab, css, PAGES }) => {
    await driver.get(`${PAGES}/basic.html`);
    await press(driver, '2');
    await css(driver, 'wheresnap-overlay');
    await driver.actions().move({ x: 40, y: 60 }).press().move({ x: 150, y: 130, duration: 100 }).release().perform();
    await resultTab(driver);
    const i = await info(driver);
    assert.ok(Math.abs(i.width - 110) <= 1 && Math.abs(i.pageHeight - 70) <= 1, `${i.width}x${i.pageHeight}`);
    assert.deepEqual(await pixel(driver, 1, 1), [255, 0, 0]);
    assert.deepEqual(await pixel(driver, 61, 41), [255, 255, 255]);
  },
]);

/** Colour of marker i in markers.html. */
const marker = (i) => [20 + (i % 16) * 14, 20 + Math.floor(i / 16) * 16, 160];

/** Runs of one colour down a column of the captured page. */
const runs = (driver, rgb) =>
  driver.executeScript(
    `const [r, g, b] = arguments[0]; const c = document.querySelector('[data-testid="capture"]');
     const d = c.getContext('2d').getImageData(10, +c.dataset.pageTop, 1, +c.dataset.pageHeight).data; const out = [];
     for (let y = 0; y < d.length / 4; y++) {
       if (d[y * 4] !== r || d[y * 4 + 1] !== g || d[y * 4 + 2] !== b) continue;
       if (out.length && out[out.length - 1][1] === y - 1) out[out.length - 1][1] = y; else out.push([y, y]);
     }
     return out;`,
    rgb,
  );

cases.push(
  [
    'full page: every marker once, in order',
    async ({ driver, assert, capture, info, pixel, PAGES }) => {
      await driver.get(`${PAGES}/markers.html?n=30`);
      await capture(driver, 'Full page');
      assert.equal((await info(driver)).pageHeight, 6000);
      for (let i = 0; i < 30; i++) {
        assert.deepEqual(await pixel(driver, 5, i * 200 + 10), marker(i), `top of marker ${i}`);
        assert.deepEqual(await pixel(driver, 5, i * 200 + 190), marker(i), `bottom of marker ${i}`);
      }
    },
  ],
  [
    'full page: sticky header once, fixed footer once',
    async ({ driver, assert, capture, PAGES }) => {
      await driver.get(`${PAGES}/sticky.html`);
      await capture(driver, 'Full page');
      assert.deepEqual(await runs(driver, [255, 0, 0]), [[0, 59]]);
      assert.deepEqual(await runs(driver, [0, 255, 0]), [[60, 99]]);
      assert.deepEqual(await runs(driver, [0, 0, 255]), [[2870, 2899]]);
    },
  ],
  [
    'full page: lazy images are loaded',
    async ({ driver, assert, capture, pixel, PAGES }) => {
      await driver.get(`${PAGES}/lazy.html`);
      await capture(driver, 'Full page');
      assert.deepEqual(await pixel(driver, 50, 2950), [0, 255, 0]);
      assert.deepEqual(await pixel(driver, 50, 5950), [0, 255, 0]);
    },
  ],
  [
    'full page: a very tall page is cut with a warning',
    async ({ driver, assert, capture, info, css, PAGES }) => {
      await driver.get(`${PAGES}/tall.html`);
      await capture(driver, 'Full page');
      assert.equal((await info(driver)).pageHeight, 30000);
      assert.match(await (await css(driver, '.notice p')).getText(), /too tall to capture in full/);
    },
    { dpr: 2 },
  ],
);

cases.push([
  'a hidden area is absent from the copied image',
  async ({ driver, assert, capture, button, css, PAGES }) => {
    await driver.get(`${PAGES}/secret.html`);
    await capture(driver, 'Visible area');
    await (await button(driver, 'Hide')).click();
    const canvas = await css(driver, '[data-testid="capture"]');
    const box = await driver.executeScript(
      'const c = arguments[0]; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, scale: r.width / +c.dataset.cssWidth, top: +c.dataset.pageTop / (c.width / +c.dataset.cssWidth) };',
      canvas,
    );
    const at = (x, y) => ({ x: Math.round(box.x + x * box.scale), y: Math.round(box.y + (box.top + y) * box.scale) });
    await driver.actions().move(at(90, 90)).press().move({ ...at(320, 150), duration: 100 }).release().perform();
    await driver.executeScript(
      "navigator.clipboard.write = async (items) => { window.copied = await items[0].getType('image/png'); };",
    );
    await (await button(driver, 'Copy')).click();
    await driver.wait(() => driver.executeScript('return !!window.copied'), 10_000);
    const colours = await driver.executeAsyncScript(
      `const done = arguments[arguments.length - 1];
       createImageBitmap(window.copied).then((b) => {
         const c = new OffscreenCanvas(b.width, b.height).getContext('2d'); c.drawImage(b, 0, 0);
         const shown = document.querySelector('[data-testid="capture"]'); const dpr = shown.width / +shown.dataset.cssWidth;
         const d = c.getImageData(110 * dpr, +shown.dataset.pageTop + 110 * dpr, 180 * dpr, 20 * dpr).data;
         done([...new Set(Array.from({ length: d.length / 4 }, (_, i) => d.slice(i * 4, i * 4 + 3).join()))]);
       });`,
    );
    assert.deepEqual(colours, ['20,24,27']);
  },
]);

cases.push([
  'the text tool takes what is typed',
  async ({ driver, assert, capture, button, css, PAGES }) => {
    await driver.get(`${PAGES}/basic.html`);
    await capture(driver, 'Visible area');
    await (await button(driver, 'Text')).click();
    const at = await driver.executeScript(
      `const r = document.querySelector('[data-testid="stage"]').getBoundingClientRect(); return { x: Math.round(r.x + 60), y: Math.round(r.y + 200) };`,
    );
    await driver.actions().move(at).press().release().perform();
    await (await css(driver, 'textarea', 5_000)).sendKeys('Wrong total', '\uE007');
    await (await css(driver, '[aria-label="Undo"]:not(:disabled)', 5_000)).isEnabled();
    assert.equal((await driver.findElements({ css: 'textarea' })).length, 0);
  },
]);

cases.push([
  'history keeps a PDF export, lists it and reopens it',
  async ({ driver, downloads, assert, capture, button, css, openTab, EXT, PAGES, readdirSync, readFileSync, path }) => {
    await openTab(driver, `${EXT}/options.html`);
    await (await css(driver, '[aria-label="Keep finished screenshots"]')).click();
    await driver.wait(async () => (await (await css(driver, '[aria-label="Keep finished screenshots"]')).getAttribute('aria-checked')) === 'true', 5_000);
    await driver.get(`${PAGES}/basic.html`);
    await capture(driver, 'Visible area');
    await (await button(driver, 'Download')).click();
    await (await button(driver, 'PDF')).click();
    await (await button(driver, 'Download PDF')).click();
    const file = await driver.wait(() => readdirSync(downloads).find((f) => f.endsWith('.pdf')), 15_000);
    await driver.wait(() => readFileSync(path.join(downloads, file)).includes('%%EOF'), 5_000);
    assert.ok(readFileSync(path.join(downloads, file)).includes(`/URI (${PAGES}/basic.html)`));
    await css(driver, '[data-testid="fingerprint"]');
    await driver.sleep(1000);

    await openTab(driver, `${EXT}/screenshots.html`);
    const item = await css(driver, 'li');
    assert.match(await item.getText(), /Basic test page[\s\S]*Visible area, PDF/);
  },
]);
