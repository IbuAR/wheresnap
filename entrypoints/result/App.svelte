<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { browser } from 'wxt/browser';
  import { copyImage } from '../../lib/export/copy';
  import DownloadPanel from './DownloadPanel.svelte';
  import { fileName } from '../../lib/export/filename';
  import Message from '../../lib/ui/Message.svelte';
  import Button from '../../lib/ui/Button.svelte';
  import { flatten } from '../../lib/editor/render';
  import { coverBoxes, placeOnBar, leftBehind, visible } from '../../lib/editor/bar';
  import { addMark, change, newHistory, clipped, overlaps, redo, removeMark, replaceMark, undo, type Colour, type Doc, type Mark, type Rect, type Hide } from '../../lib/editor/model';
  import { textBox } from '../../lib/editor/shapes';
  import { keep } from '../../lib/store/keep';
  import { historyItem, type HistoryItem } from '../../lib/store/history';
  import Editor from './Editor.svelte';
  import Toolbar from './Toolbar.svelte';
  import ToolOptions from './ToolOptions.svelte';
  import Zoom from './Zoom.svelte';
  import type { Settings as ToolSettings, Tool } from './tools';
  import Brand from '../../lib/ui/Brand.svelte';
  import { compose, type BarStyle, type Composed } from '../../lib/compose/draw';
  import type { BarInfo } from '../../lib/compose/layout';
  import { cropShot, shiftAddress, snapCrop } from '../../lib/editor/crop';
  import type { CaptureRecord } from '../../lib/types';
  import { getSettings, type Settings } from '../../lib/settings';
  import { formatTime } from '../../lib/compose/layout';
  import { getCapture } from '../../lib/store/temporary';

  const query = new URLSearchParams(location.search);
  const id = query.get('id') ?? '';
  /** Set when a screenshot is reopened from history. */
  const savedId = query.get('saved');
  let canvas = $state() as HTMLCanvasElement;
  let ready = $state(false);
  /** Why there is no screenshot to show. */
  let problem = $state<'gone' | 'failed' | null>(null);
  let page = $state.raw<Composed>({ pageLeft: 0, pageTop: 0, pageWidth: 0, pageHeight: 0 });
  let width = $state(0);
  let height = $state(0);
  let label = $state('');

  let notice = $state<{ kind: 'success' | 'error' | 'warning'; text: string } | null>(null);

  let panel = $state(false);
  /** The button that opened the panel, to give the focus back to. */
  let opener: HTMLElement | undefined;
  let dpr = $state(1);
  let history = $state.raw(newHistory());
  let tool = $state<Tool>('select');
  let picked = $state(false);
  let toolSettings = $state<ToolSettings>({ colours: { arrow: 'red', text: 'red', highlight: 'yellow' }, thickness: 4, fontSize: 14, cover: 'solid' });
  let zoom = $state(1);
  let selectedId = $state<string | null>(null);
  let shot = $state.raw<CaptureRecord>();
  let style: BarStyle;
  let info: BarInfo | null;
  /** For a reopened screenshot, whose bar is part of the image. */
  let savedItem: HistoryItem | undefined;
  let composing = $state(false);
  let cropDraft = $state.raw<Rect>({ x: 0, y: 0, width: 0, height: 0 });
  /** The crop being shown. While cropping, the whole page is shown so the area can grow again. */
  const view = $derived(tool === 'crop' ? null : history.present.crop);
  let shown = $state.raw<Rect | null>(null);
  /** Where the page's top-left (before any crop) is in the image, in CSS pixels. */
  const origin = $derived({ x: page.pageLeft / dpr - (shown?.x ?? 0), y: page.pageTop / dpr - (shown?.y ?? 0) });
  const size = $derived({ width, height });
  const image = () => flatten(canvas, history.present.marks, origin, dpr, shown, page.bar);
  const place = (mark: Mark) => placeOnBar(mark, page.bar, origin, shown);
  /** Undo can change the crop under a selection; a mark it puts out of sight is no longer selected. */
  const selected = $derived(history.present.marks.find((m) => m.id === selectedId && visible(m, shown, page.bar, origin)));
  /** Whether any cover reaches the bar, which shows the title and address. */
  const barCovered = $derived.by(() => {
    const covers = history.present.marks.filter((m) => m.type === 'hide');
    if (!savedItem) return covers.some((m) => m.onBar);
    const { bar } = savedItem;
    // An older item doesn't say where its bar is, so any cover may be over it.
    return bar === undefined ? covers.length > 0 : covers.some((m) => bar !== null && overlaps(m, bar));
  });

  /** Where the bar is in the image being saved. */
  function barInImage() {
    if (!savedItem) return page.bar?.area ?? null;
    const { bar } = savedItem;
    if (!bar || !shown) return bar;
    const left = clipped(bar, shown);
    return left.width && left.height ? { ...left, x: left.x - shown.x, y: left.y - shown.y } : null;
  }

  /** Puts the finished image in history, if the user keeps one. */
  async function remember(final: HTMLCanvasElement, type: Settings['fileType']) {
    const { id, mode, time, title, url } = shot!;
    try {
      await keep(final, {
        id,
        mode,
        time,
        type,
        dpr,
        title: barCovered ? '' : title,
        url: barCovered ? new URL(url).origin : url,
        address: exportAddress,
        bar: barInImage(),
      });
    } catch (error) {
      console.warn('Not saved to history', error);
      notice = { kind: 'error', text: 'The screenshot couldn’t be saved to history.' };
    }
  }

  /** The PDF writes the address as text too, so a cover over the bar's address must remove that. */
  const exportAddress = $derived.by(() => {
    if (!address) return undefined;
    const field = { ...address.field, x: address.field.x - origin.x, y: address.field.y - origin.y };
    const hidden = history.present.marks.some(
      (m) => m.type === 'hide' && (m.onBar?.parts.includes('address') || coverBoxes(m, shown, page.bar, origin).some((box) => overlaps(box, field))),
    );
    return hidden ? undefined : address;
  });


  let latest = 0;
  /** The crop last asked for, which may still be being drawn. */
  let requested: Rect | null = null;
  /** Draws the bar and the page, or the cropped part of it, at full resolution. */
  async function draw(crop: Rect | null) {
    const turn = ++latest;
    requested = crop;
    composing = true;
    const next = document.createElement('canvas');
    const composed = await compose(crop ? cropShot(shot!, crop) : shot!, info, next, style);
    // A newer crop may have been asked for while this one was being drawn.
    if (turn !== latest) return;
    canvas.width = next.width;
    canvas.height = next.height;
    canvas.getContext('2d')!.drawImage(next, 0, 0);
    page = composed;
    address = savedItem ? shiftAddress(savedItem.address, crop) : composed.address;
    shown = crop;
    width = canvas.width / dpr;
    height = canvas.height / dpr;
    composing = false;
  }

  $effect(() => {
    const crop = view;
    if (ready && JSON.stringify(crop) !== JSON.stringify(requested)) void draw(crop);
  });

  /** The image to export, once it shows the applied crop: leaves the crop tool, which shows the whole page. */
  async function finished() {
    if (tool === 'crop') chooseTool('select');
    await tick();
    while (composing) await new Promise((resolve) => setTimeout(resolve, 20));
    return image();
  }

  function chooseTool(next: Tool) {
    if (next === 'crop') cropDraft = history.present.crop ?? { x: 0, y: 0, width: shot!.width, height: shot!.height };
    tool = next;
    picked = true;
    selectedId = null;
    notice = null;
  }

  function applyCrop() {
    apply({ ...history.present, crop: snapCrop(cropDraft, shot!) });
    tool = 'select';
  }

  function apply(next: Doc) {
    notice = null;
    history = change(history, next);
  }
  /** An edit of a cover over the bar starts from what is on screen; what a crop hid besides stays covered. */
  function edit(mark: Mark) {
    const before = history.present.marks.find((m) => m.id === mark.id)!;
    const rest = leftBehind(before, shown, { x: 0, y: 0, width: shot!.width, height: shot!.height });
    // Under the others, so they never stand between a click and the mark being edited.
    const left = rest.map((box): Mark => ({ id: crypto.randomUUID(), type: 'hide', style: (before as Hide).style, ...box }));
    const kept = { ...history.present, marks: [...left, ...history.present.marks] };
    apply(replaceMark(kept, place(mark)));
  }
  function select(id: string | null) {
    if (id) notice = null;
    selectedId = id;
  }
  const remove = () => selected && apply(removeMark(history.present, selected.id));

  function setOptions({ colour, thickness, fontSize, cover }: { colour?: Colour; thickness?: number; fontSize?: number; cover?: 'solid' | 'pixels' }) {
    if (colour && tool !== 'select' && tool !== 'crop' && tool !== 'hide') toolSettings.colours[tool] = colour;
    if (thickness) toolSettings.thickness = thickness;
    if (fontSize) toolSettings.fontSize = fontSize;
    if (cover) toolSettings.cover = cover;
    // The chosen mark follows its options.
    if (!selected || (tool !== 'select' && tool !== selected.type)) return;
    let changed: Mark = colour && 'colour' in selected ? { ...selected, colour } : selected;
    if (cover && changed.type === 'hide') changed = { ...changed, style: cover };
    if (thickness && changed.type === 'arrow') changed = { ...changed, width: thickness };
    if (fontSize && changed.type === 'text') changed = { ...changed, fontSize, ...textBox(changed.text, fontSize) };
    apply(replaceMark(history.present, changed));
  }

  function onkeydown(e: KeyboardEvent) {
    const typing = e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement;
    if (e.key === 'Escape') {
      if (panel) opener?.focus();
      panel = false;
      selectedId = null;
      if (tool === 'crop') chooseTool('select');
    }
    if (e.key === 'Enter' && tool === 'crop' && !(e.target instanceof HTMLButtonElement)) applyCrop();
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
    let final: HTMLCanvasElement | undefined;
    try {
      await copyImage(async () => (final = await finished()));
      notice = { kind: 'success', text: 'Copied. Paste it into your bug report or message.' };
    } catch {
      notice = { kind: 'error', text: 'The image couldn’t be copied. Download it instead.' };
      return;
    }
    await remember(final!, 'png');
  }

  const fromHistory = (item: HistoryItem): CaptureRecord => ({
    id: item.id,
    mode: item.mode,
    time: item.time,
    title: item.title,
    url: item.url,
    parts: [{ blob: item.image, x: 0, y: 0 }],
    width: item.width,
    height: item.height,
    dpr: item.dpr,
    cut: false,
  });

  onMount(() =>
    load().catch((error) => {
      console.warn('Screenshot not opened', error);
      problem = 'failed';
    }),
  );

  async function load() {
    const saved = savedId ? await historyItem(savedId) : undefined;
    savedItem = saved;
    const record = saved ? fromHistory(saved) : await getCapture(id);
    if (!record) {
      problem = 'gone';
      return;
    }
    const settings = await getSettings();
    type = settings.fileType;
    pages = settings.pdfPages;
    dpr = record.dpr;
    const about = { title: record.title, url: record.url, time: formatTime(record.time, settings.time) };
    shot = record;
    // A saved image already has its bar.
    info = settings.bar && !saved ? about : null;
    style = { position: settings.position, colour: settings.barColour };
    await draw(null);
    // Shrunk to fit the window to begin with; never enlarged.
    zoom = Math.min(1, (window.innerWidth - 40) / width);
    label = settings.bar ? `Screenshot of ${about.title}, ${about.url}, ${about.time}` : `Screenshot of ${about.title}`;
    name = fileName(settings.fileName, record);
    if (record.cut) notice = { kind: 'warning', text: 'This page is too tall to capture in full. The image stops before the end of the page.' };
    ready = true;
  }
</script>

<header>
  <Brand />
  {#if ready}
    <Toolbar
      tool={picked ? tool : null}
      canUndo={history.past.length > 0}
      canRedo={history.future.length > 0}
      ontool={chooseTool}
      onundo={() => (history = undo(history))}
      onredo={() => (history = redo(history))}
    />
  {/if}
  <div class="actions">
    {#if !problem}
      <Button icon="copy" disabled={!ready} onclick={copy}>Copy</Button>
      <Button kind="secondary" icon="download" disabled={!ready} aria-expanded={panel} onclick={(e: MouseEvent) => {
        opener = e.currentTarget as HTMLElement;
        panel = !panel;
      }}>Download</Button>
    {/if}
  </div>
</header>
<svelte:window {onkeydown} />
{#if panel}
  <DownloadPanel image={finished} bind:name bind:type bind:pages address={exportAddress} {dpr} onsaved={async (saved) => remember(await finished(), saved)} />
{/if}
<main class={{ centre: problem }}>
  {#if problem === 'failed'}
    <h2 class="title">This screenshot couldn’t be opened</h2>
    <p class="muted">Take the screenshot again to continue.</p>
  {:else if problem}
    <h2 class="title">This capture is no longer available</h2>
    <p class="muted">Captures are deleted when you close their tab, unless history is on.<br />Take the screenshot again to continue.</p>
    <Button kind="secondary" onclick={() => browser.runtime.openOptionsPage()}>Open history options</Button>
  {/if}
  {#if ready}
    <!-- Always takes its space, so the image doesn't move when the options change. -->
    <div class="options-row">
      {#if notice}
        <!-- A message takes the options' place, so the image stays put. -->
        <div class="notice" style:width="{width * zoom}px"><Message kind={notice.kind}>{notice.text}</Message></div>
      {:else}
        <ToolOptions {tool} settings={toolSettings} {selected} onchange={setOptions} ondelete={remove} oncancel={() => chooseTool('select')} onapply={applyCrop} />
      {/if}
    </div>
    <Zoom {zoom} onchange={(z) => (zoom = z)} />
  {/if}
  <!-- Working on the image dismisses the message. -->
  <div class="capture" role="presentation" hidden={!!problem} onpointerdown={() => (notice = null)}>
    <canvas
      bind:this={canvas}
      data-testid="capture"
      data-ready={ready && !composing}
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
        clip={shown}
        bar={page.bar}
        {place}
        base={canvas}
        {dpr}
        crop={tool === 'crop' ? cropDraft : null}
        bounds={{ x: 0, y: 0, width: shot!.width, height: shot!.height }}
        oncrop={(rect) => (cropDraft = rect)}
        selected={selectedId}
        onselect={select}
        onadd={(mark) => apply(addMark(history.present, place(mark)))}
        onedit={edit}
        onremove={(id) => apply(removeMark(history.present, id))}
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
    min-width: 320px;
    max-width: 100%;
  }
  .centre {
    justify-content: center;
    /* Evenly padded: the room under a capture would push the message up. */
    padding-bottom: 20px;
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
