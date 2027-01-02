<script lang="ts">
  /** A section read through, with what its source sets beside each passage. */
  import { address, entries, rest } from './data';
  import type { Here } from './here';
  import type { Aside, Entry } from './types';
  import { t } from './tongue.svelte';
  import Icon from './Icon.svelte';
  import Place from './Place.svelte';
  import Sa from './Sa.svelte';
  import Said from './Said.svelte';
  import Text from './Text.svelte';
  let { h }: { h: Here } = $props();

  const layers = $derived(Object.keys(h.c.layers)), k0 = $derived(layers[0]);
  const aids = $derived(Object.entries(h.c.beside).filter(([, b]) => b.kind !== 'image'));
  let notes = $state.raw<Record<string, Record<string, Entry[]>>>({}), open = $state<Record<string, boolean>>({}), failed = $state(false);
  $effect(() => {
    Promise.all(aids.map(async ([k]) => [k, await entries(h.c, 'c', k, h.ps.map((x) => x.at))] as const)).then((x) => (notes = Object.fromEntries(x)), () => (failed = true));
  });
  const beside = (id: string) => aids.flatMap(([k, b]) => { const e = (notes[k]?.[id] ?? []).filter((x) => x.text); return e.length ? [{ k, b, e }] : []; });
  const above = $derived(h.way.flatMap((n) => (n.id && n.id !== h.ps[0]?.p.id ? beside(n.id).map((x) => ({ ...x, id: n.id! })) : [])));
  const script = (e?: string) => (e ? h.c.editions[e].script : 'devanagari');
  const last = $derived(!h.after && aids.filter(([, b]) => b.rest));
  const heads = (a?: Aside[]) => (a ?? []).filter((x) => x.kind !== 'front_matter'), front = (a?: Aside[]) => (a ?? []).filter((x) => x.kind === 'front_matter');
</script>

<svelte:head><title>{h.c.id.split('/')[1]} {h.c.cite} {h.path.join('.')} · vedavid</title></svelte:head>

{#snippet commentary(x: { k: string; b: { name?: string; en?: string }; e: Entry[] })}
  <div class="com"><p class="mu"><Sa w={x.b.name ?? ''} size={16} /> {#if x.b.en}<span class="en">{x.b.en}</span>{/if}</p>
    {#each x.e as e}{#if e.label}<p class="mu" style="font-size: 15px"><Text text={e.label} /></p>{/if}<p class="ct"><Text text={e.text ?? ''} /></p>{/each}</div>
{/snippet}
{#snippet asides(list: Aside[] | undefined, from: string)}
  {#each front(list) as x}<details class="front"><summary class="i rt" data-tip="the source’s own foreword" aria-label="the source’s own foreword"><Icon name="print" size={20} /></summary><p class="mu"><Text text={x.text} script={from} /></p></details>{/each}
  {#each heads(list) as x}<p class="mu head"><Text text={x.text} script={from} /></p>{/each}
{/snippet}

<main class="page read">
  <Place {h} page="read" size={26}>
    <a class="i lt" data-tip="learn it" aria-label="learn it" href={address('learn', h.c.id, h.path, h.by)}><Icon name="full" size={25} /></a>
    <a class="i lt" data-tip="suggest a correction" aria-label="suggest a correction" href={address('review', h.c.id, h.path, h.by)}><Icon name="brush" size={25} /></a>
  </Place>
  {#each above as x}{@render commentary(x)}{/each}
  <ol>
    {#each h.ps as { p } (p.id)}
      {@const l = p.l[k0]}{@const from = script(l?.edition)}{@const com = beside(p.id)}
      <li id={p.id}>
        <span class="sa mu num">{t(p.n)}</span>
        <div style="min-width: 0">
          {@render asides(l?.before, from)}
          {#if l?.beside?.title}<p class="mu head"><Text text={l.beside.title.join(' ')} /></p>{/if}
          <Said meta={l?.meta} names={h.c.said} script={from} part="over" />
          {#if l?.text}<p class="tx"><Text text={l.text} script={from} /></p>{:else if !l?.meta}<p class="row mu" style="gap: 10px"><Icon name="gap" size={26} />{l?.state === 'unsettled' ? 'perhaps held, but not yet tied to its place' : 'not held'}</p>{/if}
          <Said meta={l?.meta} names={h.c.said} script={from} part="under" />
          {@render asides(l?.after, from)}
          {#each Object.entries(p.recensions ?? {}).filter(([, r]) => r.text) as [k, r]}<p class="mu" style="font-size: 16px"><Sa w={(h.c.recensions[k] ?? k).toLowerCase()} /></p><p class="tx"><Text text={r.text!} script={script(r.edition)} /></p>{/each}
          {#if open[p.id]}{#each com as x}{@render commentary(x)}{/each}{/if}
        </div>
        {#if com.length}<button class="i lt" data-tip="the commentary set beside it" aria-label="the commentary on {p.n}" aria-expanded={!!open[p.id]} onclick={() => (open[p.id] = !open[p.id])}><Icon name="print" size={24} /></button>{/if}
      </li>
    {/each}
  </ol>
  {#if failed}<p class="mu">The commentary could not be fetched. Look at the connection, and open the page again.</p>{/if}
  {#if last}{#each last as [k, b]}{#await rest(h.c, 'c', k) then e}{@render commentary({ k, b, e })}{/await}{/each}{/if}
  <div class="between foot">
    {#if h.before}<a class="i rt" data-tip="the section before" aria-label="the section before" href={address('read', h.c.id, h.before.path, h.by)}><Icon name="prev" size={30} /></a>{:else}<span></span>{/if}
    {#if h.after}<a class="i lt" data-tip="the next section" aria-label="the next section" href={address('read', h.c.id, h.after.path, h.by)}><Icon name="next" size={30} /></a>{/if}
  </div>
</main>

<style>
  .read { max-width: 980px; }
  ol { margin-top: 24px; }
  li { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; gap: 0 20px; padding: 16px 0; border-top: 1px solid var(--rule); }
  .num { font-size: 16px; padding-top: 5px; }
  .tx { font-size: 22px; }
  .head { font-size: 16px; padding-bottom: 4px; }
  .com { margin: 14px 0 18px; padding-left: 16px; border-left: 2px solid var(--rule-2); }
  .ct { font-size: 19px; margin-top: 4px; }
  li > button { align-self: start; }
  .front summary { list-style: none; cursor: pointer; color: var(--faint); }
  .front summary::-webkit-details-marker { display: none; }
  .foot { margin-top: 24px; }
  @media (max-width: 860px) {
    ol { margin-top: 10px; }
    li { grid-template-columns: 30px minmax(0, 1fr) 44px; gap: 0 8px; padding: 10px 0; }
    .tx { font-size: 19px; } .ct { font-size: 17px; }
  }
</style>
