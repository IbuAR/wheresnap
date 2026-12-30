<script lang="ts">
  import Button from '../../lib/ui/Button.svelte';
  import Message from '../../lib/ui/Message.svelte';
  import { downloadBlob } from '../../lib/export/download';
  import { toBlob } from '../../lib/export/encode';
  import { safeName } from '../../lib/export/filename';

  let { canvas, name = $bindable() }: { canvas: HTMLCanvasElement; name: string } = $props();
  let saved = $state('');
  let failed = $state(false);

  async function download() {
    failed = false;
    try {
      const filename = `${safeName(name)}.png`;
      await downloadBlob(await toBlob(canvas), filename);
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
    <label class="label" for="file-name">File name</label>
    <input id="file-name" type="text" bind:value={name} spellcheck="false" />
    <Button icon="download" wide onclick={download}>Download PNG</Button>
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
