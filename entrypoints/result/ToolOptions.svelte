<script lang="ts">
  import Choice from '../../lib/ui/Choice.svelte';
  import type { Colour } from '../../lib/editor/model';
  import type { Settings, Tool } from './tools';

  let { tool, settings, onchange }: { tool: Tool; settings: Settings; onchange: (patch: Partial<Settings>) => void } = $props();

  const COLOURS: Colour[] = ['red', 'blue', 'green', 'yellow', 'black'];
  const THICKNESS = [
    { value: '2', label: 'Thin' },
    { value: '4', label: 'Medium' },
    { value: '7', label: 'Thick' },
  ] as const;
</script>

{#if tool === 'arrow'}
  <div class="options" role="group" aria-label="Tool options">
    <span class="small muted">Colour</span>
    {#each COLOURS as colour (colour)}
      <button
        type="button"
        class="swatch"
        aria-label={colour}
        aria-pressed={settings.colour === colour}
        style:--swatch="var(--mark-{colour})"
        onclick={() => onchange({ colour })}
      ></button>
    {/each}
    <span class="small muted">Thickness</span>
    <Choice label="Thickness" value={String(settings.thickness)} options={THICKNESS} onchange={(v) => onchange({ thickness: Number(v) })} />
  </div>
{/if}

<style>
  .options {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 6px 12px 6px 16px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--corner-panel);
    box-shadow: var(--shadow);
  }
  .swatch {
    width: 28px;
    height: 28px;
    padding: 0;
    border: 4px solid var(--surface);
    border-radius: 50%;
    background: var(--swatch);
    box-shadow: 0 0 0 1px var(--field-line);
    cursor: pointer;
  }
  .swatch[aria-pressed='true'] {
    box-shadow: 0 0 0 2px var(--ink);
  }
</style>
