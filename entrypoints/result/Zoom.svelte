<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';

  let { zoom, onchange }: { zoom: number; onchange: (zoom: number) => void } = $props();
  const STEPS = [0.1, 0.25, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3];
  const smaller = () => onchange(STEPS.findLast((s) => s < zoom - 0.005) ?? STEPS[0]!);
  const larger = () => onchange(STEPS.find((s) => s > zoom + 0.005) ?? STEPS.at(-1)!);
</script>

<div class="zoom" role="group" aria-label="Zoom">
  <button type="button" aria-label="Zoom out" onclick={smaller}><Icon name="minus" /></button>
  <span class="label">{Math.round(zoom * 100)}%</span>
  <button type="button" aria-label="Zoom in" onclick={larger}><Icon name="plus" /></button>
</div>

<style>
  .zoom {
    position: fixed;
    right: 20px;
    bottom: 16px;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--corner-control);
    box-shadow: var(--shadow);
  }
  span {
    min-width: 44px;
    text-align: center;
  }
  button {
    display: flex;
    padding: 6px;
    border: 0;
    border-radius: var(--corner-small);
    background: transparent;
    cursor: pointer;
  }
  button:hover {
    background: var(--subtle);
  }
</style>
