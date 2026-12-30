<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from 'wxt/browser';
  import Button from '../../lib/ui/Button.svelte';
  import Brand from '../../lib/ui/Brand.svelte';
  import { compose } from '../../lib/compose/draw';
  import { getCapture } from '../../lib/store/temporary';

  const id = new URLSearchParams(location.search).get('id') ?? '';
  let canvas: HTMLCanvasElement;
  let ready = $state(false);
  let gone = $state(false);
  let size = $state({ pageTop: 0, pageHeight: 0, width: 0, title: '' });

  onMount(async () => {
    const record = await getCapture(id);
    if (!record) {
      gone = true;
      return;
    }
    const out = await compose(record, canvas);
    size = { pageTop: out.pageTop, pageHeight: out.pageHeight, width: canvas.width / record.dpr, title: record.title };
    ready = true;
  });
</script>

<header>
  <Brand />
</header>
<main class:centre={gone}>
  {#if gone}
    <h2 class="title">This capture is no longer available</h2>
    <p class="muted">Captures are deleted when you close their tab, unless history is on.<br />Take the screenshot again to continue.</p>
    <Button kind="secondary" onclick={() => browser.runtime.openOptionsPage()}>Open history options</Button>
  {/if}
  <div class="capture" hidden={gone}>
    <canvas
      bind:this={canvas}
      data-testid="capture"
      data-ready={ready}
      data-page-top={size.pageTop}
      data-page-height={size.pageHeight}
      style:width="{size.width}px"
      aria-label="Screenshot of {size.title}"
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
