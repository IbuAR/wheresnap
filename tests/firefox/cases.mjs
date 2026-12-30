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
