// Drives the built extension in the installed Firefox. Needs `pnpm build:e2e:firefox` and scripts/serve.mjs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Builder, By, until } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

export const PAGES = 'http://localhost:4321';
const ID = 'wheresnap@wheresnap.app';
const UUID = '7b0f3c1a-5a4e-4c77-9d5e-0c1d2e3f4a5b';
export const EXT = `moz-extension://${UUID}`;

export async function start({ dpr = 1 } = {}) {
  const work = mkdtempSync(path.join(tmpdir(), 'wheresnap-ff-'));
  const xpi = path.join(work, 'ext.zip');
  execFileSync('zip', ['-qr', xpi, '.'], { cwd: '.output-e2e/firefox-mv3' });
  const options = new firefox.Options()
    .addArguments('-headless', '-width=1000', '-height=800')
    .setPreference('extensions.webextensions.uuids', JSON.stringify({ [ID]: UUID }))
    .setPreference('layout.css.devPixelsPerPx', String(dpr))
    .setPreference('browser.download.folderList', 2)
    .setPreference('browser.download.dir', work);
  const driver = await new Builder()
    .forBrowser('firefox')
    .setFirefoxOptions(options)
    .setFirefoxService(new firefox.ServiceBuilder().addArguments('--allow-system-access'))
    .build();
  await driver.installAddon(xpi, true);
  return {
    driver,
    downloads: work,
    async quit() {
      await driver.quit();
      rmSync(work, { recursive: true, force: true });
    },
  };
}

/** WebDriver may not navigate to extension pages, so ask Firefox itself to open the tab. */
export async function openTab(driver, url) {
  const before = await driver.getAllWindowHandles();
  await driver.setContext(firefox.Context.CHROME);
  await driver.executeScript(
    `gBrowser.selectedTab = gBrowser.addTab(arguments[0], { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });`,
    url,
  );
  await driver.setContext(firefox.Context.CONTENT);
  const handle = await driver.wait(async () => (await driver.getAllWindowHandles()).find((h) => !before.includes(h)), 10_000);
  await driver.switchTo().window(handle);
  await driver.wait(async () => (await driver.getCurrentUrl()) === url, 10_000);
}

export const css = (driver, selector, timeout = 30_000) => driver.wait(until.elementLocated(By.css(selector)), timeout);
export const button = (driver, text) =>
  driver.wait(until.elementLocated(By.xpath(`//button[.//text()[normalize-space()="${text}"] or normalize-space(.)="${text}"]`)), 15_000);

/** Opens the popup as a tab pointed at the page in the current tab, and returns that page's handle. */
export async function openPopup(driver) {
  const pageHandle = await driver.getWindowHandle();
  const url = await driver.getCurrentUrl();
  await openTab(driver, `${EXT}/popup.html`);
  const tabId = await driver.executeAsyncScript(
    `const [url, done] = arguments; browser.tabs.query({}).then((t) => done(t.find((x) => x.url === url).id));`,
    url,
  );
  await driver.close();
  await driver.switchTo().window(pageHandle);
  await openTab(driver, `${EXT}/popup.html?tab=${tabId}`);
  return pageHandle;
}

/** Switches to the result tab once it has drawn. */
export async function resultTab(driver) {
  await driver.wait(async () => {
    for (const handle of await driver.getAllWindowHandles()) {
      await driver.switchTo().window(handle);
      if ((await driver.getCurrentUrl()).startsWith(`${EXT}/result.html`)) return true;
    }
    return false;
  }, 40_000);
  await css(driver, '[data-testid="capture"][data-ready="true"]', 40_000);
}

export async function capture(driver, mode) {
  const page = await openPopup(driver);
  // A script click: at pixel ratio 2 the popup-as-tab is too narrow for WebDriver to scroll to.
  await driver.executeScript('arguments[0].click()', await button(driver, mode));
  if (mode === 'Full page') {
    // Switching tabs would fail the capture, so wait from here without switching.
    // Asked of Firefox's own window: a script in a page can go unanswered while tabs are switching.
    await driver.setContext(firefox.Context.CHROME);
    await driver.wait(
      () => driver.executeScript(`return gBrowser.tabs.some((t) => t.linkedBrowser.currentURI.spec.includes('/result.html'))`),
      60_000,
    );
    await driver.setContext(firefox.Context.CONTENT);
  }
  await resultTab(driver);
  return page;
}

export const info = (driver) =>
  driver.executeScript(`const c = document.querySelector('[data-testid="capture"]'); return {
    width: +c.dataset.pageWidth, height: c.height, imageWidth: c.width, pageTop: +c.dataset.pageTop, pageHeight: +c.dataset.pageHeight };`);

export const pixel = (driver, x, y) =>
  driver.executeScript(
    `const [x, y] = arguments; const c = document.querySelector('[data-testid="capture"]');
     return [...c.getContext('2d').getImageData(x + +c.dataset.pageLeft, y + +c.dataset.pageTop, 1, 1).data].slice(0, 3);`,
    x,
    y,
  );
