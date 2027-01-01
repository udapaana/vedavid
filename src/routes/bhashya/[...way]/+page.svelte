<script lang="ts">
  /** A commentary that is a book by itself, by its own pages. */
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { address, book, bookAddress, contents, pages, sections, sheets } from '$lib/data';
  import type { Book, BookNode } from '$lib/types';
  import { t } from '$lib/tongue.svelte';
  import Icon from '$lib/Icon.svelte';
  import Levels from '$lib/Levels.svelte';
  import Lost from '$lib/Lost.svelte';
  import Sa from '$lib/Sa.svelte';
  import Text from '$lib/Text.svelte';

  const parts = $derived((page.params.way ?? '').split('/').filter(Boolean));
  interface Leaf { b: Book; path: string[]; node: BookNode; text: [string, string][][]; before?: string[]; after?: string[]; passage?: string[] }
  let it = $state.raw<Leaf>(), failed = $state(false);
  const same = (a: string, b: string) => a === b || (/^\d+$/.test(a) && /^\d+$/.test(b) && +a === +b);
  async function open(p: string[]): Promise<Leaf> {
    const work = p.slice(0, 3).join('/'), b = await book(work, p[3]), all = pages(b), want = p.slice(4);
    const i = Math.max(0, all.findIndex((x) => want.every((k, j) => x.path[j] !== undefined && same(x.path[j], k))));
    let passage: string[] | undefined;
    if (b.paged) { const c = await contents(work); passage = sections(c.schemes[0], c.n).find((s) => s.path.length === all[i].path.length && s.path.every((n, j) => same(n, all[i].path[j])))?.path; }
    return { b, path: all[i].path, node: all[i].node, text: await sheets(b, all[i].node), before: all[i - 1]?.path, after: all[i + 1]?.path, passage };
  }
  $effect(() => { const p = parts; failed = false; open(p).then((x) => { if (p === parts) { it = x; scrollTo(0, 0); } }, () => (failed = true)); });
  const name = (x: string) => x.replace(/^\+/, '').trim() || '–';
  const levels = $derived.by(() => {
    const o: { name: string; items: { k: string; label: string }[]; on: string }[] = [];
    let nodes = it?.b.tree;
    for (const k of it?.path ?? []) { if (!nodes) break; if (nodes.length > 1) o.push({ name: '', items: nodes.map((n) => ({ k: n.k, label: name(n.t) })), on: k }); nodes = nodes.find((n) => n.k === k)?.parts; }
    return o;
  });
  /** What was chosen at a level, and the way that led to it. */
  function pick(d: number, k: string) {
    const path: string[] = []; let nodes: BookNode[] | undefined = it!.b.tree, seen = -1;
    for (const on of it!.path) { if (nodes!.length > 1) seen++; if (seen === d && nodes!.length > 1) { path.push(k); break; } path.push(on); nodes = nodes!.find((n) => n.k === on)?.parts; }
    goto(bookAddress(it!.b.work, it!.b.k, path));
  }
</script>

<svelte:head><title>{it ? `${it.b.work.split('/')[1]} ${it.b.k}` : 'bhāṣya'} · vedavid</title></svelte:head>

{#if failed}<Lost />{:else if it}
  <main class="page two">
    <section aria-label="divisions">
      <a class="up mu" href="/texts"><Icon name="up" size={15} /><Sa w={it.b.of} size={16} /></a>
      <h1><Sa w={it.b.name} size={22} /></h1>
      {#if it.b.en}<p class="mu">{it.b.en}</p>{/if}
      <div style="margin-top: 18px"><Levels {levels} {pick} /></div>
      {#if it.passage}<a class="i rt" data-tip="the text of this anuvāka" aria-label="the text of this anuvāka" href={address('learn', it.b.work, it.passage)}><Icon name="full" /></a>{/if}
    </section>
    <section aria-label="the text">
      {#each it.text as sheet}{#each sheet as [label, text]}
        {#if label}<p class="mu" style="margin-top: 20px; font-size: 16px"><Text text={label} /></p>{/if}
        <p class="tx"><Text {text} /></p>
      {/each}{/each}
      <div class="between" style="margin-top: 24px">
        {#if it.before}<a class="i rt" data-tip="the page before" aria-label="the page before" href={bookAddress(it.b.work, it.b.k, it.before)}><Icon name="prev" size={30} /></a>{:else}<span></span>{/if}
        {#if it.after}<a class="i lt" data-tip="the next page" aria-label="the next page" href={bookAddress(it.b.work, it.b.k, it.after)}><Icon name="next" size={30} /></a>{/if}
      </div>
    </section>
  </main>
{/if}

<style>
  .up { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; }
  .tx { font-size: 20px; margin-top: 12px; max-width: 860px; }
  @media (max-width: 860px) { .tx { font-size: 18px; } }
</style>
