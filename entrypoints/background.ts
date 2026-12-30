import { browser } from 'wxt/browser';
import { browserApi, type Tab } from '../lib/capture/api';
import { capture } from '../lib/capture';
import { captureShowing } from '../lib/capture/visible';
import { cropShot, rectFrom, removeOverlay, selectionOverlay } from '../lib/capture/area';
import { isBlocked, PageChanged, type FailReason } from '../lib/capture/errors';
import { getJob, setJob } from '../lib/capture/job';
import { Cancelled } from '../lib/capture/scroll-stitch';
import { forgetTab, purgeCaptures, putCapture } from '../lib/store/temporary';
import { safeTitle, stripQuery } from '../lib/address';
import { getSettings } from '../lib/settings';
import { COLORS } from '../lib/compose/colors';
import type { CaptureMode, CaptureRecord, Message, Shot } from '../lib/types';

/** Coordinates only; keeps no state in memory because the browser may stop it at any time. */
export default defineBackground(() => {
  // A job still "running" when the background starts belongs to a capture that was cut off.
  void getJob().then((job) => (job?.state === 'running' && !running ? setJob(null, job.tabId) : undefined));

  browser.runtime.onMessage.addListener((message: Message, sender) => {
    if (message.type === 'capture') void start(message.mode, message.tabId);
    if (message.type === 'cancel') cancelled = true;
    if (message.type === 'area' && sender.tab?.id !== undefined) void finishArea(sender.tab.id, message);
  });
  browser.commands.onCommand.addListener((command) => {
    const mode = command.replace('capture-', '') as CaptureMode;
    if (command.startsWith('capture-')) void start(mode);
  });
  browser.tabs.onRemoved.addListener((tabId) => void forgetTab(tabId));
  browser.runtime.onStartup.addListener(() => void purgeCaptures());
});

let running = false;
let cancelled = false;

async function findTab(tabId?: number): Promise<Tab> {
  const tab = tabId === undefined
    ? (await browser.tabs.query({ active: true, lastFocusedWindow: true }))[0]!
    : await browser.tabs.get(tabId);
  if (!tab.active) await browser.tabs.update(tab.id!, { active: true });
  return { id: tab.id!, windowId: tab.windowId, title: tab.title ?? '', url: tab.url ?? '' };
}

async function start(mode: CaptureMode, tabId?: number) {
  if (running) return;
  // Taken before anything is awaited, so a second trigger can't slip in.
  running = true;
  cancelled = false;
  try {
    const tab = await findTab(tabId);
    await setJob(null, tab.id);
    if (isBlocked(tab.url)) return await fail(tab.id, 'blocked');
    await guard(tab, async () => {
      // The selection layer answers with an 'area' message once the user has dragged.
      if (mode === 'area') return void (await browserApi.run(tab.id, selectionOverlay, [COLORS['bar-dark-bg']]));
      await browserApi.run(tab.id, removeOverlay, []);
      const time = Date.now();
      const shot = await capture(browserApi, tab, mode, {
        isCancelled: () => cancelled,
        onPart: (done, total) => void setJob({ tabId: tab.id, state: 'running', done, total }),
      });
      await setJob(null, tab.id);
      if (shot) await openResult(tab, mode, time, shot);
    });
  } finally {
    running = false;
  }
}

async function finishArea(tabId: number, { start, end, view }: Extract<Message, { type: 'area' }>) {
  const tab = await findTab(tabId);
  await guard(tab, async () => {
    const time = Date.now();
    const blob = await captureShowing(browserApi, tab);
    await openResult(tab, 'area', time, cropShot(blob, rectFrom(start, end, view), view.dpr));
  });
}

const fail = (tabId: number, reason: FailReason) => setJob({ tabId, state: 'failed', reason });

async function guard(tab: Tab, work: () => Promise<void>) {
  try {
    await work();
  } catch (error) {
    if (error instanceof Cancelled) return void (await setJob(null, tab.id));
    console.warn('Capture failed', error);
    await fail(tab.id, error instanceof PageChanged ? 'changed' : 'blocked');
  }
}

async function openResult(tab: Tab, mode: CaptureMode, time: number, shot: Shot) {
  const { hideQuery } = await getSettings();
  // Removed before it is stored, so the full address is nowhere.
  const url = hideQuery ? stripQuery(tab.url) : tab.url;
  const title = hideQuery ? safeTitle(tab.title, tab.url) : tab.title;
  const record: CaptureRecord = { ...shot, id: crypto.randomUUID(), mode, time, title, url };
  await putCapture(record);
  const result = await browser.tabs.create({ url: browser.runtime.getURL(`/result.html?id=${record.id}`), windowId: tab.windowId });
  await putCapture({ ...record, tabId: result.id });
}
