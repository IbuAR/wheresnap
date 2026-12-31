<script lang="ts">
  import { browser } from 'wxt/browser';
  import Button from '../../lib/ui/Button.svelte';
  import Choice from '../../lib/ui/Choice.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';
  import Toggle from '../../lib/ui/Toggle.svelte';
  import { getSettings, updateSettings, type Settings } from '../../lib/settings';
  import BarPreview from './BarPreview.svelte';
  import FileName from './FileName.svelte';

  let settings = $state<Settings>();
  let shortcuts = $state<{ name: string; keys: string }[]>([]);
  let manualShortcuts = $state(false);
  const MODE_NAMES: Record<string, string> = { 'capture-visible': 'Visible area', 'capture-area': 'Selected area', 'capture-full': 'Full page' };

  void getSettings().then((s) => (settings = s));
  void browser.commands.getAll().then((all) => {
    // The browser lists them by name; show them in the order of the popup.
    shortcuts = Object.entries(MODE_NAMES).flatMap(([command, name]) => all.filter((c) => c.name === command).map((c) => ({ name, keys: c.shortcut || 'Not set' })));
  });

  const set = async (patch: Partial<Settings>) => (settings = await updateSettings(patch));

  async function changeShortcuts() {
    const commands = browser.commands as { openShortcutSettings?: () => Promise<void> };
    if (commands.openShortcutSettings) return commands.openShortcutSettings();
    if (import.meta.env.FIREFOX) return void (manualShortcuts = true);
    await browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
  }
</script>

<PageHeader current="options" />
<main>
  <h1 class="title">Options</h1>
  {#if settings}
    <section aria-labelledby="bar">
      <h2 class="heading" id="bar">Info bar</h2>
      <BarPreview {settings} />
      <div class="row">
        <span class="label">Show the info bar</span>
        <Toggle label="Show the info bar" checked={settings.bar} onchange={(bar) => set({ bar })} />
      </div>
      <div class="row">
        <span class="label">Position</span>
        <Choice label="Position" value={settings.position} options={[{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }]} onchange={(position) => set({ position })} />
      </div>
      <div class="row">
        <span class="label">Colour</span>
        <Choice label="Colour" value={settings.barColour} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} onchange={(barColour) => set({ barColour })} />
      </div>
      <div class="row">
        <span class="label">Time</span>
        <Choice label="Time" value={settings.time} options={[{ value: 'local', label: 'Local' }, { value: 'utc', label: 'UTC' }]} onchange={(time) => set({ time })} />
      </div>
      <div class="row">
        <span>
          <span class="label">Hide the query in addresses</span><br />
          <span class="small muted">Removes everything after ? or #, which can contain private details.</span>
        </span>
        <Toggle label="Hide the query in addresses" checked={settings.hideQuery} onchange={(hideQuery) => set({ hideQuery })} />
      </div>
    </section>

    <section aria-labelledby="files">
      <h2 class="heading" id="files">Files</h2>
      <div class="row">
        <span class="label">File type</span>
        <Choice label="File type" value={settings.fileType} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'pdf', label: 'PDF' }]} onchange={(fileType) => set({ fileType })} />
      </div>
      <div class="row">
        <span class="label">PDF pages</span>
        <Choice label="PDF pages" value={settings.pdfPages} options={[{ value: 'long', label: 'One long page' }, { value: 'a4', label: 'Split into A4' }]} onchange={(pdfPages) => set({ pdfPages })} />
      </div>
      <FileName {settings} onchange={(fileName) => set({ fileName })} />
    </section>

    <section aria-labelledby="history">
      <h2 class="heading" id="history">History</h2>
      <div class="row">
        <span>
          <span class="label">Keep finished screenshots</span><br />
          <span class="small muted">Stored only on this device, up to 500 MB. Anything you hid stays hidden.</span>
        </span>
        <Toggle label="Keep finished screenshots" checked={settings.history} onchange={(history) => set({ history })} />
      </div>
    </section>

    <section aria-labelledby="shortcuts">
      <h2 class="heading" id="shortcuts">Shortcuts</h2>
      {#each shortcuts as s (s.name)}
        <div class="row">
          <span class="label">{s.name}</span>
          <span class="muted">{s.keys}</span>
        </div>
      {/each}
      <div><Button kind="secondary" onclick={changeShortcuts}>Change shortcuts</Button></div>
      {#if manualShortcuts}
        <p class="muted" role="status">Open Add-ons and themes, choose the gear button, then Manage Extension Shortcuts.</p>
      {/if}
    </section>
  {/if}
</main>

<style>
  :global(body) {
    background: var(--ground);
  }
  main {
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-width: 920px;
    margin: 0 auto;
    padding: 44px 20px 48px;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 24px;
    background: var(--surface);
    border-radius: var(--corner-panel);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
</style>
