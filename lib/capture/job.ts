import { browser } from 'wxt/browser';
import { FAILURES, type FailReason } from './errors';

/** What the current or last capture is doing. Kept in session storage because the background may be stopped. */
export type Job =
  | { tabId: number; state: 'running'; done: number; total: number }
  | { tabId: number; state: 'failed'; reason: FailReason };

export async function getJob(): Promise<Job | undefined> {
  return (await browser.storage.session.get('job')).job as Job | undefined;
}

export function watchJob(listener: (job: Job | undefined) => void) {
  browser.storage.session.onChanged.addListener((changes) => {
    if ('job' in changes) listener(changes.job!.newValue as Job | undefined);
  });
}

let queue: Promise<void> = Promise.resolve();

/** Stores the job and shows it on the toolbar icon. Calls take effect in the order made. */
export function setJob(job: Job | null, tabId = job?.tabId): Promise<void> {
  queue = queue.then(() => write(job, tabId)).catch((error) => console.warn('Job status not saved', error));
  return queue;
}

async function write(job: Job | null, tabId: number | undefined) {
  if (job) await browser.storage.session.set({ job });
  else await browser.storage.session.remove('job');
  if (tabId === undefined) return;
  const failed = job?.state === 'failed';
  const text = !job ? '' : failed ? '!' : `${Math.round((job.done / job.total) * 100)}%`;
  try {
    await browser.action.setBadgeBackgroundColor({ tabId, color: failed ? '#b8233a' : '#16222f' });
    await browser.action.setBadgeTextColor({ tabId, color: '#ffffff' });
    // The tooltip first, so it is there as soon as the badge is.
    await browser.action.setTitle({ tabId, title: failed ? `Wheresnap: ${FAILURES[job.reason]}` : 'Wheresnap' });
    await browser.action.setBadgeText({ tabId, text });
  } catch {
    // The tab has been closed; there is no icon to update.
  }
}
