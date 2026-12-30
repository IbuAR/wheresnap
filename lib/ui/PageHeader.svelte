<script lang="ts">
  import Brand from './Brand.svelte';

  let { current }: { current: 'history' | 'options' } = $props();
</script>

<header>
  <Brand />
  <nav>
    <a href="/screenshots.html" aria-current={current === 'history' ? 'page' : undefined}>History</a>
    <a href="/options.html" aria-current={current === 'options' ? 'page' : undefined}>Options</a>
  </nav>
</header>

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 64px;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  nav {
    display: flex;
    gap: 4px;
  }
  a {
    padding: 10px 16px;
    border-radius: var(--corner-control);
    color: var(--primary);
    font-weight: 600;
    text-decoration: none;
  }
  a:hover,
  a[aria-current] {
    background: var(--tint);
  }
</style>
