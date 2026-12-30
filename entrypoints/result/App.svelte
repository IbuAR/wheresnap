<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from 'wxt/browser';
  import { copyImage } from '../../lib/export/copy';
  import DownloadPanel from './DownloadPanel.svelte';
  import { defaultName } from '../../lib/export/filename';
  import Message from '../../lib/ui/Message.svelte';
  import Button from '../../lib/ui/Button.svelte';
  import Brand from '../../lib/ui/Brand.svelte';
  import { compose, type Composed } from '../../lib/compose/draw';
  import { getSettings, type Settings } from '../../lib/settings';
  import { formatTime } from '../../lib/compose/layout';
  import { getCapture } from '../../lib/store/temporary';

  const id = new URLSearchParams(location.search).get('id') ?? '';
  let canvas = $state() as HTMLCanvasElement;
  let ready = $state(false);
  let gone = $state(false);
  let page = $state<Composed>({ pageLeft: 0, pageTop: 0, pageWidth: 0, pageHeight: 0 });
  let width = $state(0);
  let label = $state('');

  let notice = $state<{ kind: 'success' | 'error' | 'warning'; text: string } | null>(null);

  let panel = $state(false);
  let name = $state('');
  let type = $state<Settings['fileType']>('png');
  let pages = $state<Settings['pdfPages']>('long');
  let dpr = $state(1);
  let address = $state.raw<Composed['address']>();

  async function copy() {
    notice = null;
    try {
      await copyImage(canvas);
      notice = { kind: 'success', text: 'Copied. Paste it into your bug report or message.' };
    } catch {
      notice = { kind: 'error', text: 'The image couldn’t be copied. Download it instead.' };
    }
  }

  onMount(async () => {
    const record = await getCapture(id);
    if (!record) {
      gone = true;
      return;
    }
    const settings = await getSettings();
    type = settings.fileType;
    pages = settings.pdfPages;
    dpr = record.dpr;
    const info = { title: record.title, url: record.url, time: formatTime(record.time, settings.time) };
    page = await compose(record, settings.bar ? info : null, canvas, { position: settings.position, colour: settings.barColour });
    width = canvas.width / record.dpr;
    address = page.address;
    label = settings.bar ? `Screenshot of ${info.title}, ${info.url}, ${info.time}` : `Screenshot of ${info.title}`;
    name = defaultName(record.url, record.time);
    if (record.cut) notice = { kind: 'warning', text: 'This page is too tall to capture in full. The image stops before the end of the page.' };
    ready = true;
  });
</script>

<header>
  <Brand />
  <div class="actions">
    {#if !gone}
      <Button icon="copy" disabled={!ready} onclick={copy}>Copy</Button>
      <Button kind="secondary" icon="download" disabled={!ready} aria-expanded={panel} onclick={() => (panel = !panel)}>Download</Button>
    {/if}
  </div>
</header>
<svelte:window onkeydown={(e) => e.key === 'Escape' && (panel = false)} />
{#if panel}
  <DownloadPanel {canvas} bind:name bind:type bind:pages {address} {dpr} />
{/if}
<main class={{ centre: gone }}>
  {#if gone}
    <h2 class="title">This capture is no longer available</h2>
    <p class="muted">Captures are deleted when you close their tab, unless history is on.<br />Take the screenshot again to continue.</p>
    <Button kind="secondary" onclick={() => browser.runtime.openOptionsPage()}>Open history options</Button>
  {/if}
  {#if notice}
    <div class="notice" style:width="{width}px"><Message kind={notice.kind}>{notice.text}</Message></div>
  {/if}
  <div class="capture" hidden={gone}>
    <canvas
      bind:this={canvas}
      data-testid="capture"
      data-ready={ready}
      data-page-left={page.pageLeft}
      data-page-top={page.pageTop}
      data-page-width={page.pageWidth}
      data-page-height={page.pageHeight}
      style:width="{width}px"
      aria-label={label}
    ></canvas>
  </div>
</main>

<style>
  :global(body) {
    background: var(--ground);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 64px;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  main {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    padding: 48px 20px 20px;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .notice {
    max-width: 100%;
  }
  .centre {
    justify-content: center;
    min-height: calc(100vh - 64px);
    padding-top: 20px;
    gap: 16px;
    text-align: center;
  }
  .capture {
    max-width: 100%;
  }
  canvas {
    display: block;
    max-width: 100%;
    height: auto;
    background: #fff;
    box-shadow: var(--shadow);
  }
</style>
