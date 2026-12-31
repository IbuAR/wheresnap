<script lang="ts">
  import { EXTENSIONS, fileName, PARTS, unknownPart } from '../../lib/export/filename';
  import type { Settings } from '../../lib/settings';

  let { settings, onchange }: { settings: Settings; onchange: (pattern: string) => void } = $props();
  // svelte-ignore state_referenced_locally
  let pattern = $state(settings.fileName);
  let field = $state() as HTMLInputElement;
  const unknown = $derived(unknownPart(pattern));
  // The sample from the design.
  const about = { url: 'https://staging.fernhill.example/checkout', title: 'Checkout, Fernhill Garden Supply', time: Date.UTC(2026, 11, 30, 14, 12, 8), mode: 'visible' as const };

  function change(next: string) {
    pattern = next;
    // Only a pattern that works is saved.
    if (!unknownPart(next)) onchange(next);
  }

  function add(part: string) {
    const at = field.selectionStart ?? pattern.length;
    change(`${pattern.slice(0, at)}{${part}}${pattern.slice(field.selectionEnd ?? at)}`);
  }
</script>

<label class="label" for="pattern">File name</label>
<input
  id="pattern"
  type="text"
  spellcheck="false"
  bind:this={field}
  value={pattern}
  aria-invalid={!!unknown}
  aria-describedby="pattern-note"
  oninput={(e) => change(e.currentTarget.value)}
/>
{#if unknown}
  <p class="small error" id="pattern-note" role="alert">{unknown} isn’t a known part. Use domain, title, date, time or mode.</p>
{:else}
  <p class="small muted" id="pattern-note">Example: {fileName(pattern, about)}.{EXTENSIONS[settings.fileType]}</p>
{/if}
<div class="parts">
  <span class="small muted">Add:</span>
  {#each PARTS as part (part)}
    <button type="button" onclick={() => add(part)}>{part}</button>
  {/each}
</div>

<style>
  input {
    width: 100%;
    height: 40px;
    margin-top: -10px;
    padding: 0 12px;
    background: var(--surface);
    border: 1px solid var(--field-line);
    border-radius: var(--corner-control);
  }
  input[aria-invalid='true'] {
    border: 2px solid var(--danger);
  }
  p {
    margin-top: -10px;
  }
  .error {
    color: var(--danger);
  }
  .parts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: -8px;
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
</style>
