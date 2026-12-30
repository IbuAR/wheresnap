<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';
  import type { IconName } from '../../lib/ui/icons';
  import type { Tool } from './tools';

  type Props = {
    /** None until the user picks one, as designed; selecting works either way. */
    tool: Tool | null;
    canUndo: boolean;
    canRedo: boolean;
    ontool: (tool: Tool) => void;
    onundo: () => void;
    onredo: () => void;
  };
  let { tool, canUndo, canRedo, ontool, onundo, onredo }: Props = $props();

  const TOOLS: { id: Tool; label: string; icon: IconName }[] = [
    { id: 'select', label: 'Select', icon: 'select' },
    { id: 'crop', label: 'Crop', icon: 'crop' },
    { id: 'arrow', label: 'Arrow', icon: 'arrow' },
    { id: 'text', label: 'Text', icon: 'text' },
    { id: 'highlight', label: 'Highlight', icon: 'highlight' },
    { id: 'hide', label: 'Hide', icon: 'hide' },
  ];
</script>

<div class="toolbar" role="toolbar" aria-label="Editing tools">
  {#each TOOLS as t (t.id)}
    <button type="button" class="tool" aria-pressed={tool === t.id} onclick={() => ontool(t.id)}>
      <Icon name={t.icon} size={18} />{t.label}
    </button>
  {/each}
  <button type="button" class="icon" aria-label="Undo" disabled={!canUndo} onclick={onundo}><Icon name="undo" /></button>
  <button type="button" class="icon" aria-label="Redo" disabled={!canRedo} onclick={onredo}><Icon name="redo" /></button>
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px;
  }
  button {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 12px;
    border: 0;
    border-radius: var(--corner-control);
    background: transparent;
    font-weight: 600;
    cursor: pointer;
  }
  .icon {
    padding: 0 9px;
  }
  button:hover {
    background: var(--subtle);
  }
  button[aria-pressed='true'] {
    background: var(--tint);
    color: var(--primary);
  }
  button:disabled {
    background: transparent;
    color: var(--disabled);
    cursor: default;
  }
</style>
