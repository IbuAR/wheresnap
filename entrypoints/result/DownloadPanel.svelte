<script lang="ts">
  import Button from '../../lib/ui/Button.svelte';
  import Message from '../../lib/ui/Message.svelte';
  import { downloadBlob } from '../../lib/export/download';
  import { toBlob } from '../../lib/export/encode';
  import { EXTENSIONS, safeName } from '../../lib/export/filename';
  import Choice from '../../lib/ui/Choice.svelte';
  import type { PdfAddress } from '../../lib/export/pdf';
  import type { Settings } from '../../lib/settings';

  type Props = {
    canvas: HTMLCanvasElement;
    name: string;
    type: Settings['fileType'];
    pages: Settings['pdfPages'];
    address?: PdfAddress;
    /** Image pixels per CSS pixel. */
    dpr: number;
  };
  let { canvas, name = $bindable(), type = $bindable(), pages = $bindable(), address, dpr }: Props = $props();
  const TYPES = [
    { value: 'png', label: 'PNG' },
    { value: 'jpeg', label: 'JPEG' },
    { value: 'pdf', label: 'PDF' },
  ] as const;
  const label = $derived(type.toUpperCase());
  let saved = $state('');
  let failed = $state(false);

  const jpegOf = async (source: HTMLCanvasElement) => new Uint8Array(await (await toBlob(source, 'image/jpeg', 0.92)).arrayBuffer());

  async function exportPdf(): Promise<Blob> {
    // Loaded only when a PDF is wanted.
    const { makePdf } = await import('../../lib/export/pdf');
    const size = { width: canvas.width / dpr, height: canvas.height / dpr };
    const file = await makePdf([{ jpeg: await jpegOf(canvas), ...size }], address);
    return new Blob([file], { type: 'application/pdf' });
  }

  function exportFile(): Promise<Blob> {
    if (type === 'pdf') return exportPdf();
    return type === 'jpeg' ? toBlob(canvas, 'image/jpeg', 0.92) : toBlob(canvas);
  }

  async function download() {
    failed = false;
    try {
      const filename = `${safeName(name)}.${EXTENSIONS[type]}`;
      await downloadBlob(await exportFile(), filename);
      saved = filename;
    } catch {
      failed = true;
    }
  }
</script>

<div class="panel" role="dialog" aria-label="Download">
  {#if saved}
    <Message kind="success">Downloaded {saved}</Message>
  {:else}
    {#if failed}<Message kind="error">The file couldn’t be saved. Try again.</Message>{/if}
    <span class="label">File type</span>
    <Choice label="File type" value={type} options={TYPES} onchange={(t) => (type = t)} wide />
    <label class="label" for="file-name">File name</label>
    <input id="file-name" type="text" bind:value={name} spellcheck="false" />
    <Button icon="download" wide onclick={download}>Download {label}</Button>
  {/if}
</div>

<style>
  .panel {
    position: fixed;
    top: 72px;
    right: 20px;
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 390px;
    max-width: calc(100vw - 40px);
    padding: 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--corner-panel);
    box-shadow: var(--shadow);
  }
  input {
    width: 100%;
    height: 40px;
    padding: 0 12px;
    background: var(--surface);
    border: 1px solid var(--field-line);
    border-radius: var(--corner-control);
  }
</style>
