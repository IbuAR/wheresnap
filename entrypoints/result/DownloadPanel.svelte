<script lang="ts">
  import Button from '../../lib/ui/Button.svelte';
  import Message from '../../lib/ui/Message.svelte';
  import { downloadBlob } from '../../lib/export/download';
  import { toBlob } from '../../lib/export/encode';
  import { EXTENSIONS, safeName } from '../../lib/export/filename';
  import { sha256 } from '../../lib/export/hash';
  import Choice from '../../lib/ui/Choice.svelte';
  import type { PdfAddress } from '../../lib/export/pdf';
  import type { Settings } from '../../lib/settings';

  type Props = {
    /** The image with everything done to it. */
    image: () => Promise<HTMLCanvasElement>;
    name: string;
    type: Settings['fileType'];
    pages: Settings['pdfPages'];
    address?: PdfAddress;
    /** Image pixels per CSS pixel. */
    dpr: number;
    onsaved: (type: Settings['fileType']) => void;
  };
  let { image, name = $bindable(), type = $bindable(), pages = $bindable(), address, dpr, onsaved }: Props = $props();
  const TYPES = [
    { value: 'png', label: 'PNG' },
    { value: 'jpeg', label: 'JPEG' },
    { value: 'pdf', label: 'PDF' },
  ] as const;
  const PAGES = [
    { value: 'long', label: 'One long page' },
    { value: 'a4', label: 'Split into A4' },
  ] as const;
  const label = $derived(type.toUpperCase());
  let saved = $state('');
  let fingerprint = $state('');
  let copied = $state(false);
  let failed = $state(false);

  const jpegOf = async (source: HTMLCanvasElement) => new Uint8Array(await (await toBlob(source, 'image/jpeg', 0.92)).arrayBuffer());

  async function exportPdf(): Promise<Blob> {
    const canvas = await image();
    // Loaded only when a PDF is wanted.
    const { a4Slices, makePdf } = await import('../../lib/export/pdf');
    const size = { width: canvas.width / dpr, height: canvas.height / dpr };
    let file: ArrayBuffer;
    if (pages === 'long') {
      file = await makePdf([{ jpeg: await jpegOf(canvas), ...size }], address);
    } else {
      // Cut in image pixels, so no row is lost or repeated between pages.
      const slices = a4Slices(canvas.width, canvas.height);
      const parts = [];
      for (const slice of slices) {
        const part = document.createElement('canvas');
        part.width = canvas.width;
        part.height = slice.height;
        part.getContext('2d')!.drawImage(canvas, 0, -slice.y);
        parts.push({ jpeg: await jpegOf(part), width: size.width, height: slice.height / dpr });
      }
      // The address goes on the page holding the bar.
      const at = address ? slices.findLastIndex((s) => s.y <= address.field.y * dpr) : 0;
      const top = slices[at]!.y / dpr;
      const moved = address && { ...address, field: { ...address.field, y: address.field.y - top }, lines: address.lines.map((l) => ({ ...l, y: l.y - top })) };
      file = await makePdf(parts, moved, { a4: true, addressPage: at });
    }
    return new Blob([file], { type: 'application/pdf' });
  }

  async function exportFile(): Promise<Blob> {
    if (type === 'pdf') return exportPdf();
    return type === 'jpeg' ? toBlob(await image(), 'image/jpeg', 0.92) : toBlob(await image());
  }

  async function copyFingerprint() {
    await navigator.clipboard.writeText(fingerprint);
    copied = true;
  }

  async function download() {
    failed = false;
    try {
      const filename = `${safeName(name)}.${EXTENSIONS[type]}`;
      const file = await exportFile();
      await downloadBlob(file, filename);
      fingerprint = await sha256(file);
      saved = filename;
      onsaved(type);
    } catch {
      failed = true;
    }
  }
</script>

<div class="panel" role="dialog" aria-label="Download">
  {#if saved}
    <Message kind="success">Downloaded {saved}</Message>
    <p class="label">File fingerprint (SHA-256)</p>
    <p class="small muted">Keep this to check later that the file hasn’t changed.</p>
    <p class="hash small" data-testid="fingerprint">{fingerprint}</p>
    <Button kind="secondary" icon={copied ? 'check' : 'copy'} wide onclick={copyFingerprint}>{copied ? 'Copied' : 'Copy fingerprint'}</Button>
  {:else}
    {#if failed}<Message kind="error">The file couldn’t be saved. Try again.</Message>{/if}
    <span class="label">File type</span>
    <Choice label="File type" value={type} options={TYPES} onchange={(t) => (type = t)} wide />
    {#if type === 'pdf'}
      <span class="label">Pages</span>
      <Choice label="Pages" value={pages} options={PAGES} onchange={(p) => (pages = p)} wide />
    {/if}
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
  .hash {
    padding: 10px 12px;
    background: var(--subtle);
    border-radius: var(--corner-control);
    overflow-wrap: anywhere;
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
