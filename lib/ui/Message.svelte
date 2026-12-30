<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { kind, children }: { kind: 'info' | 'warning' | 'error' | 'success'; children: Snippet } = $props();
</script>

<div class={['message', kind]} role={kind === 'error' ? 'alert' : 'status'}>
  <span class="glyph"><Icon name={kind === 'success' ? 'check' : kind} size={18} /></span>
  <p>{@render children()}</p>
</div>

<style>
  .message {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 16px;
    border-radius: var(--corner-control);
    background: var(--tint);
  }
  .glyph {
    display: flex;
    padding-top: 1px;
    color: var(--primary);
  }
  .warning { background: var(--warning-tint); }
  .warning .glyph { color: var(--warning); }
  .error { background: var(--danger-tint); }
  .error .glyph { color: var(--danger); }
  .success { background: var(--success-tint); }
  .success .glyph { color: var(--success); }
</style>
