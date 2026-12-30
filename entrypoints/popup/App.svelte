<script lang="ts">
  import { browser } from 'wxt/browser';
  import Toggle from '../../lib/ui/Toggle.svelte';
  import { stripQuery } from '../../lib/address';
  import { formatTime } from '../../lib/compose/layout';
  import { getSettings, updateSettings, type Settings } from '../../lib/settings';
  import Icon from '../../lib/ui/Icon.svelte';
  import Brand from '../../lib/ui/Brand.svelte';
  import Notice from '../../lib/ui/Message.svelte';
  import { FAILURES, isBlocked } from '../../lib/capture/errors';
  import Button from '../../lib/ui/Button.svelte';
  import { getJob, setJob, watchJob, type Job } from '../../lib/capture/job';
  import type { CaptureMode, Message } from '../../lib/types';

  const MODES = [
    { mode: 'visible', label: 'Visible area', icon: 'visible' },
    { mode: 'area', label: 'Selected area', icon: 'area' },
    { mode: 'full', label: 'Full page', icon: 'full' },
  ] as const;

  // Tests open the popup as a tab and name the page under test.
  const target = new URLSearchParams(location.search).get('tab');

  let blocked = $state(false);
  let failure = $state('');
  let settings = $state<Settings>();
  let preview = $state<{ title: string; address: string; time: string }>();
  let progress = $state<{ done: number; total: number } | null>(null);
  let currentTab: number | undefined;

  async function load() {
    // Read first: only a failure from before the popup opened counts as seen.
    const jobAtOpen = getJob();
    const [tab] = target ? [await browser.tabs.get(Number(target))] : await browser.tabs.query({ active: true, currentWindow: true });
    blocked = isBlocked(tab?.url);
    if (blocked) failure = FAILURES.blocked;
    currentTab = tab?.id;
    settings = await getSettings();
    preview = { title: tab?.title ?? '', address: (settings.hideQuery ? stripQuery(tab?.url ?? '') : (tab?.url ?? '')).replace(/^https?:\/\//, ''), time: formatTime(Date.now(), settings.time) };
    await show(await jobAtOpen, true);
  }
  async function show(job: Job | undefined, opening = false) {
    if (job && job.tabId !== currentTab) return;
    progress = job?.state === 'running' ? job : null;
    if (job?.state === 'failed') {
      failure = FAILURES[job.reason];
      // Seen when the popup was opened: take it off the icon.
      if (opening) await setJob(null, job.tabId);
    }
  }

  watchJob((job) => void show(job));
  void load();

  // Whatever the user has set, not the suggested keys.
  let keys = $state<Record<string, string>>({});
  void browser.commands.getAll().then((all) => (keys = Object.fromEntries(all.map((c) => [c.name, c.shortcut ?? '']))));

  const toggleBar = async (bar: boolean) => (settings = await updateSettings({ bar }));

  const cancel = () => browser.runtime.sendMessage({ type: 'cancel' } satisfies Message);

  async function start(mode: CaptureMode) {
    const message: Message = { type: 'capture', mode, tabId: target ? Number(target) : undefined };
    failure = '';
    await browser.runtime.sendMessage(message);
    // A full page takes a while, so the popup stays to show progress.
    if (mode !== 'full') window.close();
  }
</script>

<main>
  <header>
    <Brand />
    <span class="pages">
      <button type="button" aria-label="History" onclick={() => browser.tabs.create({ url: browser.runtime.getURL('/screenshots.html') })}><Icon name="history" /></button>
      <button type="button" aria-label="Options" onclick={() => browser.runtime.openOptionsPage()}><Icon name="settings" /></button>
    </span>
  </header>
  {#if progress}
    <section>
      <h2 class="heading">Capturing full page</h2>
      <p class="muted">Part {Math.min(progress.done + 1, progress.total)} of {progress.total}. Keep this tab open until it finishes.</p>
      <progress max={progress.total} value={progress.done} aria-label="Capture progress"></progress>
      <Button kind="secondary" wide onclick={cancel}>Cancel</Button>
    </section>
  {:else}
  {#if failure}
    <Notice kind="error">{failure}</Notice>
  {/if}
  <div class="modes">
    {#each MODES as m (m.mode)}
      <button type="button" disabled={blocked} onclick={() => start(m.mode)}>
        <span class="mode-icon"><Icon name={m.icon} /></span>
        <span class="label name">{m.label}</span>
        <span class="small muted">{keys[`capture-${m.mode}`] ?? ''}</span>
      </button>
    {/each}
  </div>
    {#if settings && !blocked}
      <div class="bar-setting">
        <span class="label">Info bar</span>
        <Toggle checked={settings.bar} label="Info bar" onchange={toggleBar} />
      </div>
      {#if settings.bar && preview}
        <div class={['preview', settings.barColour]} data-testid="bar-preview">
          <p class="label">{preview.title}</p>
          <p class="address small">{preview.address}</p>
          <p class="small">{preview.time}</p>
        </div>
      {/if}
    {/if}
  {/if}
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 336px;
    padding: 12px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 36px;
    padding-left: 8px;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 0 8px 4px;
  }
  progress {
    appearance: none;
    width: 100%;
    height: 8px;
    border: 0;
    border-radius: 999px;
    overflow: hidden;
    background: var(--line);
  }
  progress::-webkit-progress-bar { background: var(--line); }
  progress::-webkit-progress-value { background: var(--primary); }
  progress::-moz-progress-bar { background: var(--primary); }
  .bar-setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 8px 0;
    border-top: 1px solid var(--line);
  }
  .preview {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: var(--corner-control);
    background: var(--bar-light-bg);
    color: var(--bar-light-ink);
  }
  .address {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--bar-light-field);
  }
  .dark {
    background: var(--bar-dark-bg);
    color: var(--bar-dark-ink);
  }
  .dark .address {
    background: var(--bar-dark-field);
    color: var(--bar-dark-field-ink);
  }
  .pages {
    display: flex;
    gap: 4px;
  }
  .pages button {
    display: flex;
    padding: 8px;
    border: 0;
    border-radius: var(--corner-control);
    background: transparent;
    cursor: pointer;
  }
  .pages button:hover {
    background: var(--tint);
  }
  .modes {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .modes button {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 48px;
    padding: 0 12px;
    border: 0;
    border-radius: var(--corner-control);
    background: transparent;
    cursor: pointer;
    text-align: left;
  }
  .modes button:hover {
    background: var(--tint);
  }
  .modes button:disabled,
  .modes button:disabled span {
    background: transparent;
    color: var(--disabled);
    cursor: default;
  }
  .mode-icon {
    display: flex;
    color: var(--primary);
  }
  .name {
    flex: 1;
  }
</style>
