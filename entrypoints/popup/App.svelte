<script lang="ts">
  import { browser } from 'wxt/browser';
  import Icon from '../../lib/ui/Icon.svelte';
  import Brand from '../../lib/ui/Brand.svelte';
  import Notice from '../../lib/ui/Message.svelte';
  import { FAILURES, isBlocked } from '../../lib/capture/errors';
  import { getJob, setJob } from '../../lib/capture/job';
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

  async function load() {
    const [tab] = target ? [await browser.tabs.get(Number(target))] : await browser.tabs.query({ active: true, currentWindow: true });
    blocked = isBlocked(tab?.url);
    if (blocked) failure = FAILURES.blocked;
    const job = await getJob();
    if (job?.state === 'failed' && job.tabId === tab?.id) {
      failure = FAILURES[job.reason];
      await setJob(null, job.tabId);
    }
  }
  void load();

  // Whatever the user has set, not the suggested keys.
  let keys = $state<Record<string, string>>({});
  void browser.commands.getAll().then((all) => (keys = Object.fromEntries(all.map((c) => [c.name, c.shortcut ?? '']))));

  async function start(mode: CaptureMode) {
    const message: Message = { type: 'capture', mode, tabId: target ? Number(target) : undefined };
    await browser.runtime.sendMessage(message);
    window.close();
  }
</script>

<main>
  <header>
    <Brand />
  </header>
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
