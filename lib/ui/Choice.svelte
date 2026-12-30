<script lang="ts" generics="T extends string">
  type Props = {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onchange: (value: T) => void;
    /** Stretch the buttons across the width. */
    wide?: boolean;
  };
  let { label, value, options, onchange, wide = false }: Props = $props();
</script>

<div role="group" aria-label={label} class={{ wide }}>
  {#each options as option (option.value)}
    <button type="button" aria-pressed={option.value === value} onclick={() => onchange(option.value)}>{option.label}</button>
  {/each}
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  button {
    height: 36px;
    padding: 0 16px;
    background: var(--surface);
    border: 1px solid var(--field-line);
    border-radius: var(--corner-control);
    font-weight: 600;
    cursor: pointer;
  }
  button:hover {
    background: var(--subtle);
  }
  button[aria-pressed='true'] {
    border: 2px solid var(--primary);
    background: var(--tint);
    color: var(--primary);
  }
  .wide button {
    flex: 1;
  }
</style>
