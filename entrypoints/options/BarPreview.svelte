<script lang="ts">
  import { drawBarPreview } from '../../lib/compose/draw';
  import { formatTime } from '../../lib/compose/layout';
  import type { Settings } from '../../lib/settings';

  let { settings }: { settings: Settings } = $props();
  let canvas = $state() as HTMLCanvasElement;
  const WIDTH = 832;
  // The sample from the design.
  const AT = Date.UTC(2026, 11, 30, 14, 12, 8);

  $effect(() => {
    const info = {
      title: 'Checkout, Fernhill Garden Supply',
      url: `https://staging.fernhill.example/checkout${settings.hideQuery ? '' : '?step=payment&cart=8842'}`,
      time: formatTime(AT, settings.time),
    };
    void drawBarPreview(canvas, info, WIDTH, settings.barColour);
  });
</script>

<canvas bind:this={canvas} data-testid="bar-preview" aria-label="How the info bar will look"></canvas>

<style>
  canvas {
    display: block;
    width: 100%;
    border-radius: var(--corner-control);
  }
</style>
