<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import { browser } from 'wxt/browser';
  import { getSettings, updateSettings } from '../../lib/settings';
  import { clearHistory, deleteFromHistory, historyItems, type HistoryItem } from '../../lib/store/history';
  import { whenLabel } from '../../lib/store/when';
  import Button from '../../lib/ui/Button.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';

  const MODES = { visible: 'Visible area', area: 'Selected area', full: 'Full page' };
  const TYPES = { png: 'PNG', jpeg: 'JPEG', pdf: 'PDF' };

  let on = $state(false);
  let items = $state.raw<HistoryItem[]>();
  let query = $state('');
  const wanted = $derived(query.trim().toLowerCase());
  const found = $derived(items?.filter((i) => `${i.title} ${i.url}`.toLowerCase().includes(wanted)) ?? []);
  const used = $derived((items?.reduce((sum, i) => sum + (i.size ?? 0), 0) ?? 0) / 1024 / 1024);
  const thumbs = new SvelteMap<string, string>();

  async function load() {
    on = (await getSettings()).history;
    const all = await historyItems();
    for (const item of all) if (!thumbs.has(item.id)) thumbs.set(item.id, URL.createObjectURL(item.thumb));
    items = all;
  }
  void load();

  async function turnOn() {
    await updateSettings({ history: true });
    on = true;
  }

  let dialog = $state() as HTMLDialogElement;

  async function remove(id: string) {
    await deleteFromHistory(id);
    await load();
  }

  async function removeAll() {
    dialog.close();
    await clearHistory();
    await load();
  }

  const address = (url: string) => url.replace(/^https?:\/\//, '');
  const open = (id: string) => browser.tabs.create({ url: browser.runtime.getURL(`/result.html?saved=${id}`) });
</script>

<!-- A screenshot saved in another tab shows when you come back. -->
<svelte:window onfocus={load} />
<PageHeader current="history" />
<main>
  <div class="top">
    <h1 class="title">History</h1>
    {#if items?.length}
      <Button kind="danger" icon="trash" onclick={() => dialog.showModal()}>Clear all</Button>
    {/if}
  </div>
  {#if items && !items.length}
    <div class="empty">
      {#if on}
        <h2 class="heading">No screenshots yet</h2>
        <p class="muted">Screenshots you copy or download will appear here.</p>
      {:else}
        <h2 class="heading">History is off</h2>
        <p class="muted">Turn it on to keep finished screenshots on this device. They are never uploaded.</p>
        <Button onclick={turnOn}>Turn on history</Button>
      {/if}
    </div>
  {:else if items}
    {#if !on}
      <p class="muted">History is off, so new screenshots aren’t saved. These were saved earlier.</p>
    {/if}
    <div class="search">
      <Icon name="search" size={18} />
      <input type="search" aria-label="Search by title or address" placeholder="Search by title or address" bind:value={query} />
    </div>
    {#if found.length}
      <ul>
        {#each found as item (item.id)}
          <li>
            <button type="button" class="open" aria-label="Open {item.title || address(item.url)}" onclick={() => open(item.id)}>
              <img src={thumbs.get(item.id)} alt="" width="112" height="70" />
              <span>
                <span class="label">{item.title || 'Screenshot'}</span>
                <span class="small muted address">{address(item.url)}</span>
                <span class="small muted">{whenLabel(item.time)}. {MODES[item.mode]}, {TYPES[item.type]}</span>
              </span>
            </button>
            <button type="button" class="delete" aria-label="Delete {item.title || address(item.url)}" title="Delete" onclick={() => remove(item.id)}>
              <Icon name="trash" />
            </button>
          </li>
        {/each}
      </ul>
      <p class="small muted">Using {used < 1 ? 'less than 1' : Math.round(used)} MB of 500 MB. The oldest screenshots are removed when it fills up.</p>
    {:else}
      <div class="empty">
        <h2 class="heading">No screenshots match "{query.trim()}"</h2>
        <p class="muted">Try part of the page title or address.</p>
        <Button kind="secondary" onclick={() => (query = '')}>Clear search</Button>
      </div>
    {/if}
  {/if}
  <dialog bind:this={dialog} aria-labelledby="clear-title">
    <h2 class="heading" id="clear-title">{items?.length === 1 ? 'Delete this screenshot?' : `Delete all ${items?.length} screenshots?`}</h2>
    <p class="muted">{items?.length === 1 ? 'It is' : 'They are'} stored only on this device, so this can’t be undone.</p>
    <div class="choices">
      <Button kind="secondary" onclick={() => dialog.close()}>Cancel</Button>
      <Button kind="danger" icon="trash" onclick={removeAll}>Delete all</Button>
    </div>
  </dialog>
</main>

<style>
  :global(body) {
    background: var(--ground);
  }
  main {
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-width: 920px;
    margin: 0 auto;
    padding: 44px 20px 48px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 40px;
  }
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    min-height: 320px;
    padding: 24px;
    background: var(--surface);
    border-radius: var(--corner-panel);
    text-align: center;
  }
  .empty p {
    max-width: 440px;
  }
  .search {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 40px;
    padding: 0 14px;
    background: var(--surface);
    border: 1px solid var(--field-line);
    border-radius: var(--corner-control);
    color: var(--muted);
  }
  .search:focus-within {
    border: 2px solid var(--primary);
    padding: 0 13px;
  }
  /* The design has no clear button in the field, and Firefox draws none. */
  input::-webkit-search-cancel-button {
    appearance: none;
  }
  input {
    flex: 1;
    background: transparent;
    border: 0;
    outline: none;
    color: var(--ink);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 20px 12px 12px;
    background: var(--surface);
    border-radius: var(--corner-control);
  }
  li:hover {
    background: var(--subtle);
  }
  .open {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 16px;
    min-width: 0;
    padding: 0;
    background: transparent;
    border: 0;
    text-align: left;
    cursor: pointer;
  }
  .open > span {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .address {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .delete {
    display: flex;
    flex: none;
    padding: 8px;
    background: transparent;
    border: 0;
    border-radius: var(--corner-control);
    cursor: pointer;
  }
  .delete:hover {
    background: var(--tint);
    color: var(--danger);
  }
  dialog {
    width: min(400px, calc(100vw - 40px));
    padding: 24px;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line);
    border-radius: var(--corner-panel);
    box-shadow: var(--shadow);
  }
  dialog::backdrop {
    background: rgb(20 24 27 / 0.45);
  }
  dialog p {
    margin: 12px 0 20px;
  }
  .choices {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  img {
    flex: none;
    object-fit: cover;
    object-position: top;
    border: 1px solid var(--line);
    border-radius: var(--corner-small);
    background: #fff;
  }
</style>
