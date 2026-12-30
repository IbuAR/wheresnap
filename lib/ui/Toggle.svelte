<script lang="ts">
  let { checked, label, onchange }: { checked: boolean; label: string; onchange: (value: boolean) => void } = $props();
</script>

<button type="button" role="switch" aria-checked={checked} aria-label={label} onclick={() => onchange(!checked)}>
  <span></span>
</button>

<style>
  button {
    flex: none;
    width: 40px;
    height: 24px;
    padding: 2px;
    border: 2px solid var(--field-line);
    border-radius: 999px;
    background: var(--surface);
    cursor: pointer;
  }
  span {
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--field-line);
  }
  button[aria-checked='true'] {
    border-color: var(--primary);
    background: var(--primary);
  }
  button[aria-checked='true'] span {
    margin-left: 16px;
    background: var(--on-primary);
  }
</style>
