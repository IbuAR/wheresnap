<script lang="ts">
  import Button from '../../lib/ui/Button.svelte';
  import Choice from '../../lib/ui/Choice.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import type { Colour, Mark } from '../../lib/editor/model';
  import type { Settings, Tool } from './tools';

  type Patch = { colour?: Colour; thickness?: number; fontSize?: number; cover?: Settings['cover'] };
  type Props = {
    tool: Tool;
    settings: Settings;
    selected: Mark | undefined;
    onchange: (patch: Patch) => void;
    ondelete: () => void;
    oncancel: () => void;
    onapply: () => void;
  };
  let { tool, settings, selected, onchange, ondelete, oncancel, onapply }: Props = $props();

  const NAMES: Record<Mark['type'], string> = { arrow: 'Arrow', text: 'Text', highlight: 'Highlight', hide: 'Cover' };
  /** With the select tool the options belong to the chosen mark; otherwise to the tool. */
  const about = $derived(tool === 'select' ? selected?.type : tool);
  const colour = $derived(
    tool === 'select' ? (selected && 'colour' in selected ? selected.colour : undefined) : tool === 'crop' || tool === 'hide' ? undefined : settings.colours[tool],
  );
  const covering = $derived(tool === 'hide' || (tool === 'select' && selected?.type === 'hide'));
  const cover = $derived(tool === 'select' && selected?.type === 'hide' ? selected.style : settings.cover);
  const COVERS = [
    { value: 'solid', label: 'Solid box' },
    { value: 'pixels', label: 'Pixels' },
  ] as const;

  const COLOURS: Colour[] = ['red', 'blue', 'green', 'yellow', 'black'];
  const THICKNESS = [
    { value: '2', label: 'Thin' },
    { value: '4', label: 'Medium' },
    { value: '7', label: 'Thick' },
  ] as const;
  const SIZES = [
    { value: '12', label: 'Small' },
    { value: '14', label: 'Medium' },
    { value: '20', label: 'Large' },
  ] as const;
</script>

{#if tool === 'crop'}
  <div class="options" role="group" aria-label="Tool options">
    <span class="small muted">Drag the handles to crop</span>
    <button type="button" class="cancel" onclick={oncancel}>Cancel</button>
    <Button onclick={onapply}>Apply crop</Button>
  </div>
{:else if about}
  <div class="options" role="group" aria-label="Tool options">
    {#if tool === 'select'}
      <span class="small muted">{NAMES[selected!.type]} selected</span>
    {:else}
      <span class="small muted">{covering ? 'Cover with' : 'Colour'}</span>
    {/if}
    {#if covering}
      <Choice label="Cover with" value={cover} options={COVERS} onchange={(c) => onchange({ cover: c })} />
      <span class="small muted">Hidden content can’t be recovered from the exported file.</span>
    {:else}
      <span class="swatches">
        {#each COLOURS as c (c)}
          <button type="button" class="swatch" aria-label={c} aria-pressed={colour === c} style:--swatch="var(--mark-{c})" onclick={() => onchange({ colour: c })}></button>
        {/each}
      </span>
    {/if}
    {#if tool === 'arrow'}
      <span class="small muted">Thickness</span>
      <Choice label="Thickness" value={String(settings.thickness)} options={THICKNESS} onchange={(v) => onchange({ thickness: Number(v) })} />
    {/if}
    {#if tool === 'text'}
      <span class="small muted">Size</span>
      <Choice label="Size" value={String(settings.fontSize)} options={SIZES} onchange={(v) => onchange({ fontSize: Number(v) })} />
    {/if}
    {#if tool === 'select'}
      <button type="button" class="delete" onclick={ondelete}><Icon name="trash" size={18} />Delete</button>
    {/if}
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
  .cancel {
    height: 40px;
    padding: 0 12px;
    background: transparent;
    border: 0;
    border-radius: var(--corner-control);
    color: var(--primary);
    font-weight: 600;
    cursor: pointer;
  }
  .delete {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 16px;
    background: var(--surface);
    border: 1px solid var(--field-line);
    border-radius: var(--corner-control);
    color: var(--danger);
    font-weight: 600;
    cursor: pointer;
  }
  .swatches {
    display: flex;
    gap: 2px;
  }
  .swatch {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    background: transparent;
    border: 2px solid transparent;
    border-radius: 50%;
    cursor: pointer;
  }
  .swatch::before {
    content: '';
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    background: var(--swatch);
    border: 1px solid var(--field-line);
    border-radius: 50%;
  }
  .swatch[aria-pressed='true'] {
    border-color: var(--ink);
  }
</style>
