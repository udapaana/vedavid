<script lang="ts">
  /** To learn a section: the whole of it, its openings, or nothing but memory. */
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { address, bookAddress } from './data';
  import type { Here } from './here';
  import { tabs, units, type Unit } from './layers';
  import { words, code, type Cell } from './pieces';
  import { flip, mark, me } from './me.svelte';
  import { source, t } from './tongue.svelte';
  import Icon from './Icon.svelte';
  import Place from './Place.svelte';
  import Sa from './Sa.svelte';
  import Said from './Said.svelte';
  let { h }: { h: Here } = $props();

  const all = $derived(tabs(h.c)), asked = page.url.searchParams.get('layer');
  let k = $state(asked ?? ''), us = $state.raw<Unit[]>([]), failed = $state(false);
  const tab = $derived(all.find((x) => x.k === k) ?? all[0]);
  let a = $state(0), b = $state(0), g = $state<0 | 1 | 2>(0), look = $state(false), sel = $state('');
  const first = Math.max(0, h.ps.findIndex((x) => x.p.id === page.url.searchParams.get('p')));
  a = b = first;
  $effect(() => {
    const x = tab; failed = false;
    units(h, x).then((u) => { if (x !== tab) return; if (u.length !== us.length && us.length) a = b = 0; us = u; }, () => (failed = true));
  });
  const N = $derived(us.length - 1), lo = $derived(Math.min(a, Math.max(0, N))), hi = $derived(Math.min(b, Math.max(0, N)));
  const shown = $derived(us.slice(lo, hi + 1)), whole = $derived(lo === 0 && hi === N && N > 0);
  const go = (x: number, y: number) => { a = Math.max(0, x); b = Math.min(N, y); look = false; sel = ''; };

  interface Line { ws: Cell[][]; aside?: boolean; roman: boolean; of?: Unit }
  const lines: Line[] = $derived(shown.flatMap((u) => (u.lines.length || !u.meta ? u.lines : [{ t: '' }]).map((l: { t: string; aside?: boolean }, i) => ({ ws: words(source(l.t, u.script), u.script === 'iast'), aside: l.aside, roman: u.script === 'iast', of: i === 0 && u.meta ? u : undefined }))));
  const chars = $derived(lines.reduce((n, l) => n + l.ws.reduce((m, w) => m + w.reduce((q, c) => q + c.t.length, 0), 0), 0));
  const big = $derived((chars > 420 ? .46 : chars > 200 ? .52 : chars > 90 ? .7 : 1) * (me.z === 1 ? .78 : 1));
  const size = $derived(`clamp(${Math.round(38 * Math.max(big, .6))}px, ${(5 * big).toFixed(2)}vw, ${Math.round(72 * big)}px)`);
  const fine = $derived(chars < 6000);       // the syllables of a very long passage are not made into things to press
  const sees = (i: number, j: number) => g === 0 || look || (g === 1 && i === 0 && j === 0);
  const id = (i: number, j: number, n: number) => `${mark(h.c.id, h.by, h.path)}|${tab.k}|${lo}-${hi}|${i}-${j}-${n}`;
  const one = $derived.by(() => { const m = sel.match(/\|(\d+)-(\d+)-(\d+)$/); return m ? lines[+m[1]]?.ws[+m[2]]?.[+m[3]] : undefined; });

  const key = $derived(mark(h.c.id, h.by, h.path));
  const opening = (u: Unit) => { const w = u.lines.find((l) => !l.aside) ?? u.lines[0]; return w ? words(source(w.t, u.script), true).slice(0, 2).map((x) => x.filter((c) => c.k === 'text').map((c) => t(c.t)).join('')).join(' ') : '…'; };
  const from = (n: number, back: number) => Math.max(0, Math.min(lo - back, us.length - n));
  const near = $derived(us.map((u, i) => ({ u, i })).slice(from(7, 3), from(7, 3) + 7)), list = $derived(us.map((u, i) => ({ u, i })).slice(from(16, 7), from(16, 7) + 16));
  const paged = $derived(h.c.books.filter(() => !h.by && h.path.every((n) => /^\d+$/.test(n))));
  const HOW = [['full', 'the whole text'], ['open', 'the opening only'], ['none', 'from memory']] as const;
  const lack = $derived(shown.find((u) => u.state === 'missing') ? 'not held' : shown.find((u) => u.state === 'unsettled') ? 'perhaps held, but not yet tied to its place' : shown.length && shown.every((u) => u.state === 'plain') ? 'this copy has no accents' : shown.some((u) => u.unsure) ? 'the words of this copy were not found to agree with its place' : '');
  const at = $derived(shown[0]?.p?.id);
  function keys(e: KeyboardEvent) {
    if ((e.target as Element).matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' && hi < N) go(hi + 1, hi + 1);
    if (e.key === 'ArrowLeft' && lo > 0) go(lo - 1, lo - 1);
  }
</script>

<svelte:window onkeydown={keys} />
<svelte:head><title>{h.c.id.split('/')[1]} {h.c.cite} {h.path.join('.')} · vedavid</title></svelte:head>

{#snippet links()}
  {#each paged as b}<a class="i lt" data-tip="sāyaṇa on this anuvāka" aria-label="sāyaṇa on this anuvāka" href={bookAddress(h.c.id, b, h.path)}><Icon name="print" size={25} /></a>{/each}
  <a class="i lt" data-tip="read it through" aria-label="read it through" href={address('read', h.c.id, h.path, h.by)}><Icon name="recite" size={25} /></a>
{/snippet}

<div class="sheet">
  <section class="side" aria-label="passages">
    <Place {h} page="learn">{@render links()}</Place>
    {#if us.length > 1}
      <ol class="openings">{#each list as { u, i } (i)}<li><button class="b sa" class:on={i >= lo && i <= hi} aria-pressed={i >= lo && i <= hi} aria-label="passage {i + 1}" onclick={() => go(i, i)}>{opening(u)}</button></li>{/each}</ol>
    {/if}
  </section>
  <main>
    {#if all.length > 1}
      <div class="wrap pathas" role="group" aria-label="pāṭha">{#each all as x}<button class="b" class:on={x === tab} aria-pressed={x === tab} onclick={() => { k = x.k; sel = ''; look = false; }}><Sa w={x.name} /></button>{/each}</div>
    {/if}
    {#if us.length > 1}
      <ol class="nums row" aria-label="passages">{#each near as { u, i } (i)}<li><button class="n sa" class:wide={u.label.length > 4} class:on={i >= lo && i <= hi} aria-pressed={i >= lo && i <= hi} aria-label="passage {i + 1}" onclick={() => go(i, i)}>{t(us.every((x, j) => j === 0 || x.label !== us[j - 1].label) ? u.label : String(i + 1))}</button></li>{/each}</ol>
    {/if}
    <div class="text">
      {#if shown[0]?.title}<p class="sa mu">{t(shown[0].title)}</p>{/if}
      {#each lines as l, i}
        {#if l.of}<div><Said meta={l.of.meta} names={h.c.said} script={l.of.script} part="over" /></div>{/if}
        <div class="sa line" class:aside={l.aside} class:tight={!!tab.edition || tab.k === 'pada'} style:font-size={l.aside ? '18px' : size} lang="sa">
          {#each l.ws as w, j}
            {@const see = sees(i, j)}
            <span class="w" class:veil={!see}>{#each w as c, n}{#if c.k === 'letter'}<span class="letter" class:hid={!see}>{t(c.t)}</span>{:else if c.k === 'sign'}<span class="sign" class:hid={!see} title={code(c.t)}>◦</span>{:else if c.k === 'note'}<span class="note" class:hid={!see}>{c.t}</span>{:else if fine && !c.d && !l.roman}{@const q = id(i, j, n)}<button class="c" class:sel={sel === q} class:marked={me.marks[q]} class:hid={!see} disabled={!see} aria-pressed={sel === q} onclick={() => (sel = sel === q ? '' : q)}>{t(c.t)}</button>{:else}<span class:hid={!see}>{t(c.t)}</span>{/if}{/each}</span>
          {/each}
        </div>
      {/each}
      {#if lack}<p class="row mu" style="gap: 10px">{#if lack === 'not held'}<Icon name="gap" size={30} />{/if}{lack}</p>{/if}
      {#if failed}<p class="mu">This could not be fetched. Look at the connection, and try again.</p>{/if}
      {#if g > 0}<div><button class="i rt" class:on={look} data-tip="look" aria-label="look" aria-pressed={look} onclick={() => (look = !look)}><Icon name="eye" size={30} /></button></div>{/if}
    </div>
    <div class="foot">
      <section class="syl" aria-label="the syllable you chose">
        {#if one}
          <p class="sa">{t(one.t)}</p>
          <button class="i" class:on={me.marks[sel]} aria-pressed={!!me.marks[sel]} data-tip="mark this syllable" aria-label="mark this syllable" onclick={() => flip(me.marks, sel)}><Icon name="mark" /></button>
        {/if}
        <a class="i lt" data-tip="suggest a correction" aria-label="suggest a correction" href={address('review', h.c.id, h.path, h.by, { ...(at ? { p: at } : {}), ...(tab.k !== all[0].k && !tab.edition ? { layer: tab.k } : {}) })}><Icon name="brush" /></a>
      </section>
      <div class="tools">
        <span class="row how" role="group" aria-label="how much to show">{#each HOW as [icon, tip], i}<button class="i u" class:rt={i === 0} class:on={g === i} aria-pressed={g === i} data-tip={tip} aria-label={tip} onclick={() => { g = i as 0 | 1 | 2; look = false; sel = ''; }}><Icon name={icon} /></button>{/each}</span>
        <span class="row span">
          <button class="i" data-tip="add the passage before" aria-label="add the passage before" disabled={lo === 0} onclick={() => go(lo - 1, hi)}><Icon name="addl" size={28} /></button>
          <button class="i" data-tip="add the passage after" aria-label="add the passage after" disabled={hi >= N} onclick={() => go(lo, hi + 1)}><Icon name="addr" size={28} /></button>
          <button class="i lt" class:on={whole} aria-pressed={whole} data-tip="the whole section" aria-label="the whole section" disabled={N < 1} onclick={() => (whole ? go(0, 0) : go(0, N))}><Icon name="all" size={28} /></button>
        </span>
        <span class="row on-way">
          <button class="i rt" data-tip="the passage before" aria-label="the passage before" disabled={lo === 0 && !h.before} onclick={() => (lo > 0 ? go(lo - 1, lo - 1) : h.before && goto(address('learn', h.c.id, h.before.path, h.by)))}><Icon name="prev" size={30} /></button>
          <span class="row">
            <button class="i" class:on={me.keep[key]} aria-pressed={!!me.keep[key]} data-tip="keep this, to come back to" aria-label="keep this, to come back to" onclick={() => flip(me.keep, key)}><Icon name="keep" size={28} /></button>
            <button class="i" class:on={me.heart[key]} aria-pressed={!!me.heart[key]} data-tip="known by heart" aria-label="known by heart" onclick={() => flip(me.heart, key)}><Icon name="heart" /></button>
          </span>
          <button class="i lt" data-tip="the next passage" aria-label="the next passage" disabled={hi >= N && !h.after} onclick={() => (hi < N ? go(hi + 1, hi + 1) : h.after && goto(address('learn', h.c.id, h.after.path, h.by)))}><Icon name="next" size={30} /></button>
        </span>
      </div>
    </div>
  </main>
</div>

<style>
  .sheet { display: grid; grid-template-columns: 300px minmax(0, 1fr); min-height: calc(100vh - 84px); }
  .side { padding: 20px 0 32px 40px; }
  .openings { margin-top: 14px; }
  .openings .b { font-size: 18px; max-width: 250px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; display: block; line-height: 44px; }
  main { display: flex; flex-direction: column; padding: 26px 64px 24px 88px; }
  .pathas { gap: 0 26px; font-size: 19px; }
  .nums { display: none; justify-content: flex-start; margin-top: 2px; }
  .text { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px; padding: 28px 0; }
  .line { display: flex; flex-wrap: wrap; gap: 18px .36em; line-height: 1.8; overflow-wrap: anywhere; }
  .line.tight { row-gap: 6px; }
  .line.aside { color: var(--faint); }
  .w { display: inline-flex; flex-wrap: wrap; align-items: baseline; border-radius: 3px 6px 4px 7px; }
  .veil { background: var(--veil); }
  .hid { visibility: hidden; }
  .c { line-height: inherit; white-space: pre; }
  .c.marked { background: #e6e0d3; }
  .c.sel { background: #ecdccb; }
  .foot { position: sticky; bottom: 0; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; background: var(--paper); padding: 10px 0 8px; }
  .syl { display: flex; align-items: center; gap: 8px; min-height: 72px; }
  .syl p { font-size: 40px; line-height: 1.7; margin-right: 12px; }
  .tools { display: flex; align-items: center; gap: 22px; }
  .how { gap: 4px; }
  @media (max-width: 1180px) { .tools { flex-wrap: wrap; justify-content: flex-end; gap: 4px 18px; } main { padding: 26px 32px 16px; } }
  @media (max-width: 860px) {
    .sheet { display: flex; flex-direction: column; min-height: calc(100dvh - 62px); }
    .side { padding: 8px 16px 0; }
    .openings { display: none; }
    main { flex: 1; padding: 4px 16px 0; }
    .pathas { gap: 0 16px; font-size: 17px; }
    .nums { display: flex; justify-content: space-between; margin: 2px -8px 0; }
    .nums:not(:has(li:nth-child(6))) { justify-content: flex-start; }
    .nums .n { padding: 0 2px; }
    .text { gap: 16px; padding: 14px 0; }
    .foot { flex-direction: column; align-items: stretch; gap: 0; padding: 4px 0 8px; }
    .syl { min-height: 52px; justify-content: flex-end; }
    .syl p { font-size: 30px; margin-right: auto; }
    .tools { justify-content: space-between; gap: 0; }
    .on-way { width: 100%; justify-content: space-between; }
  }
</style>
