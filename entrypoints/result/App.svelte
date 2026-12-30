<script lang="ts">
  import { onMount } from 'svelte';
  import Brand from '../../lib/ui/Brand.svelte';
  import { compose } from '../../lib/compose/draw';
  import { getCapture } from '../../lib/store/temporary';

  const id = new URLSearchParams(location.search).get('id') ?? '';
  let canvas: HTMLCanvasElement;
  let ready = $state(false);
  let size = $state({ pageTop: 0, pageHeight: 0, width: 0, title: '' });

  onMount(async () => {
    const record = await getCapture(id);
    if (!record) return;
    const out = await compose(record, canvas);
    size = { pageTop: out.pageTop, pageHeight: out.pageHeight, width: canvas.width / record.dpr, title: record.title };
    ready = true;
  });
</script>

<header>
  <Brand />
</header>
<main>
  <div class="capture">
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
