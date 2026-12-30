<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  type Props = HTMLButtonAttributes & {
    kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
    icon?: IconName;
    wide?: boolean;
    children: Snippet;
  };
  let { kind = 'primary', icon, wide = false, children, ...rest }: Props = $props();
</script>

<button type="button" class={[kind, { wide }]} {...rest}>
  {#if icon}<Icon name={icon} size={18} />{/if}
  {@render children()}
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 40px;
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: var(--corner-control);
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
  }
  .wide { width: 100%; }
  .primary { background: var(--primary); color: var(--on-primary); }
  .primary:hover { background: var(--primary-hover); }
  .secondary { background: var(--surface); border-color: var(--field-line); }
  .secondary:hover { background: var(--subtle); }
  .quiet { background: transparent; color: var(--primary); }
  .quiet:hover { background: var(--tint); }
  .danger { background: var(--surface); border-color: var(--field-line); color: var(--danger); }
  .danger:hover { background: var(--danger-tint); }
  button:disabled { background: var(--subtle); border-color: var(--line); color: var(--disabled); cursor: default; }
  .quiet:disabled { background: transparent; border-color: transparent; }
</style>
