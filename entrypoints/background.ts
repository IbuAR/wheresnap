import { browser } from 'wxt/browser';
import { browserApi, type Tab } from '../lib/capture/api';
import { capture } from '../lib/capture';
import { forgetTab, purgeCaptures, putCapture } from '../lib/store/temporary';
import type { CaptureMode, Message } from '../lib/types';

/** Coordinates only; keeps no state in memory because the browser may stop it at any time. */
export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: Message) => {
    if (message.type === 'capture') void start(message.mode, message.tabId);
  });
  browser.commands.onCommand.addListener((command) => {
    const mode = command.replace('capture-', '') as CaptureMode;
    if (command.startsWith('capture-')) void start(mode);
  });
  browser.tabs.onRemoved.addListener((tabId) => void forgetTab(tabId));
  browser.runtime.onStartup.addListener(() => void purgeCaptures());
});

async function findTab(tabId?: number): Promise<Tab> {
  const tab = tabId === undefined
    ? (await browser.tabs.query({ active: true, lastFocusedWindow: true }))[0]!
    : await browser.tabs.get(tabId);
  if (!tab.active) await browser.tabs.update(tab.id!, { active: true });
  return { id: tab.id!, windowId: tab.windowId, title: tab.title ?? '', url: tab.url ?? '' };
}

async function start(mode: CaptureMode, tabId?: number) {
  const tab = await findTab(tabId);
  const time = Date.now();
  const shot = await capture(browserApi, tab, mode);
  if (!shot) return;
  const record = { ...shot, id: crypto.randomUUID(), mode, time, title: tab.title, url: tab.url };
  await putCapture(record);
  const result = await browser.tabs.create({ url: browser.runtime.getURL(`/result.html?id=${record.id}`), windowId: tab.windowId });
  await putCapture({ ...record, tabId: result.id });
}
