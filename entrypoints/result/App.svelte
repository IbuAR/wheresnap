<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from 'wxt/browser';
  import { copyImage } from '../../lib/export/copy';
  import DownloadPanel from './DownloadPanel.svelte';
  import { fileName } from '../../lib/export/filename';
  import Message from '../../lib/ui/Message.svelte';
  import Button from '../../lib/ui/Button.svelte';
  import { flatten } from '../../lib/editor/render';
  import { addMark, change, newHistory, redo, removeMark, replaceMark, undo, type Doc } from '../../lib/editor/model';
  import Editor from './Editor.svelte';
  import Toolbar from './Toolbar.svelte';
  import ToolOptions from './ToolOptions.svelte';
  import Zoom from './Zoom.svelte';
  import type { Settings as ToolSettings, Tool } from './tools';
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
  let height = $state(0);
  let label = $state('');

  let notice = $state<{ kind: 'success' | 'error' | 'warning'; text: string } | null>(null);

  let panel = $state(false);
  let dpr = $state(1);
  let history = $state.raw(newHistory());
  let tool = $state<Tool>('select');
  let toolSettings = $state<ToolSettings>({ colour: 'red', thickness: 4 });
  let zoom = $state(1);
  let selectedId = $state<string | null>(null);
  const selected = $derived(history.present.marks.find((m) => m.id === selectedId));
  /** Where the page's top-left is in the image, in CSS pixels. */
  const origin = $derived({ x: page.pageLeft / dpr, y: page.pageTop / dpr });
  const size = $derived({ width, height });
  const image = () => flatten(canvas, history.present.marks, origin, dpr);

  const apply = (next: Doc) => (history = change(history, next));
  const remove = () => selected && apply(removeMark(history.present, selected.id));

  function setOptions(patch: Partial<ToolSettings>) {
    toolSettings = { ...toolSettings, ...patch };
    // The chosen mark follows its options.
    if (!selected || (tool !== 'select' && tool !== selected.type)) return;
    const changed = {
      ...selected,
      ...(patch.colour && { colour: patch.colour }),
      ...(patch.thickness && { width: patch.thickness }),
    };
    apply(replaceMark(history.present, changed));
  }

  function onkeydown(e: KeyboardEvent) {
    const typing = e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement;
    if (e.key === 'Escape') {
      panel = false;
      selectedId = null;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !typing) remove();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      history = e.shiftKey ? redo(history) : undo(history);
    }
  }
  let name = $state('');
  let type = $state<Settings['fileType']>('png');
  let pages = $state<Settings['pdfPages']>('long');
  let address = $state.raw<Composed['address']>();

  async function copy() {
    notice = null;
    try {
      await copyImage(image);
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
    height = canvas.height / record.dpr;
    // Shrunk to fit the window to begin with; never enlarged.
    zoom = Math.min(1, (window.innerWidth - 40) / width);
    address = page.address;
    label = settings.bar ? `Screenshot of ${info.title}, ${info.url}, ${info.time}` : `Screenshot of ${info.title}`;
    name = fileName(settings.fileName, record);
    if (record.cut) notice = { kind: 'warning', text: 'This page is too tall to capture in full. The image stops before the end of the page.' };
    ready = true;
  });
</script>

<header>
  <Brand />
  {#if ready}
    <Toolbar
      {tool}
      canUndo={history.past.length > 0}
      canRedo={history.future.length > 0}
      ontool={(t) => {
        tool = t;
        selectedId = null;
      }}
      onundo={() => (history = undo(history))}
      onredo={() => (history = redo(history))}
    />
  {/if}
  <div class="actions">
    {#if !gone}
      <Button icon="copy" disabled={!ready} onclick={copy}>Copy</Button>
      <Button kind="secondary" icon="download" disabled={!ready} aria-expanded={panel} onclick={() => (panel = !panel)}>Download</Button>
    {/if}
  </div>
</header>
<svelte:window {onkeydown} />
{#if panel}
  <DownloadPanel {image} bind:name bind:type bind:pages {address} {dpr} />
{/if}
<main class={{ centre: gone }}>
  {#if gone}
    <h2 class="title">This capture is no longer available</h2>
    <p class="muted">Captures are deleted when you close their tab, unless history is on.<br />Take the screenshot again to continue.</p>
    <Button kind="secondary" onclick={() => browser.runtime.openOptionsPage()}>Open history options</Button>
  {/if}
  {#if ready}
    <!-- Always takes its space, so the image doesn't move when the options change. -->
    <div class="options-row">
      <ToolOptions {tool} settings={toolSettings} {selected} onchange={setOptions} ondelete={remove} />
    </div>
    <Zoom {zoom} onchange={(z) => (zoom = z)} />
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
      data-css-width={width}
      style:width="{width * zoom}px"
      aria-label={label}
    ></canvas>
    {#if ready}
      <Editor
        doc={history.present}
        {tool}
        settings={toolSettings}
        {size}
        {origin}
        {zoom}
        selected={selectedId}
        onselect={(id) => (selectedId = id)}
        onadd={(mark) => apply(addMark(history.present, mark))}
        onedit={(mark) => apply(replaceMark(history.present, mark))}
      />
    {/if}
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
    flex-wrap: wrap;
    gap: 8px;
    min-height: 64px;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  main {
    display: flex;
    flex-direction: column;
    align-items: safe center;
    gap: 20px;
    padding: 20px 20px 72px;
    overflow-x: auto;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .options-row {
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: center;
    min-height: 54px;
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
    position: relative;
  }
  canvas {
    display: block;
    height: auto;
    background: #fff;
    box-shadow: var(--shadow);
  }
</style>
