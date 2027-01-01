<script lang="ts">
  /** A text by its own divisions: choose down to the lowest, and open it. */
  import type { Contents, Index, Node, Section } from './types';
  import { address, contents, scheme, sections } from './data';
  import { flip, mark, me } from './me.svelte';
  import { roman, source, t } from './tongue.svelte';
  import Icon from './Icon.svelte';
  import Levels from './Levels.svelte';
  import Sa from './Sa.svelte';
  import Where from './Where.svelte';
  let { index }: { index: Index } = $props();

  const LEARNT = ['saṃhitā', 'gāna', 'brāhmaṇa', 'āraṇyaka, upaniṣad'];
  let narrow = $state(matchMedia('(max-width: 860px)').matches);
  $effect(() => { const m = matchMedia('(max-width: 860px)'), f = () => (narrow = m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); });
  const LIMIT = $derived(narrow ? 12 : 24);
  let q = $state(''), only = $state<'' | 'keep' | 'heart'>(''), short = $state(false), sheet = $state(0);

  const shakha = $derived(index.vedas.flatMap((v) => v.shakhas).find((s) => me.find.work.startsWith(s.id + '/')) ?? index.vedas[0].shakhas[0]);
  const row = $derived(shakha.works.find((w) => w.id === me.find.work) ?? shakha.works[0]);
  const learnt = $derived(shakha.works.filter((w) => LEARNT.includes(w.group)));
  const works = $derived(learnt.includes(row) ? learnt : [row]);
  let c = $state.raw<Contents>(), failed = $state(false);
  $effect(() => { const id = row.id; failed = false; contents(id).then((x) => { if (id === row.id) c = x; }, () => (failed = true)); });
  const ours = $derived(c?.id === row.id ? c : undefined);
  const s = $derived(ours && scheme(ours, me.find.by));

  /** Down the tree by what was chosen, and by the first where nothing was. */
  const walk = $derived.by(() => {
    const levels: { name: string; items: { k: string; label: string }[]; on: string }[] = [];
    let nodes: Node[] = s?.tree ?? [], path: string[] = [], list: Section[] = [];
    while (s && nodes.length) {
      if (!nodes.some((n) => n.parts)) { list = nodes.map((node) => ({ path: [...path, node.n], node })); break; }
      const on = nodes.find((n) => n.n === me.find.at[path.length]) ?? nodes[0];
      levels.push({ name: s.divisions[on.d] ?? '', items: nodes.map((n) => ({ k: n.n, label: n.d ? (n.name ?? n.n) : '–' })), on: on.n });
      path = [...path, on.n];
      if (!on.parts) { list = [{ path, node: on }]; break; }
      if (on.r) list = [{ path, node: on }];      // passages of its own, beside its parts
      if (!on.parts.some((n) => n.parts)) { list = [...list, ...on.parts.map((node) => ({ path: [...path, node.n], node }))]; break; }
      nodes = on.parts;
    }
    if (s && !s.tree.length && ours) list = sections(s, ours.n);
    return { levels, list };
  });
  const plain = (x: string) => roman(x).normalize('NFD').replace(/[\u0300-\u036f\s’'.-]/g, '').toLowerCase();
  const say = (x?: [string, string]) => (x?.[0] && ours ? source(x[0], ours.editions[x[1]].script) : '');
  const list = $derived.by(() => {
    const wide = q.trim() || only;
    let all = wide && s && ours ? sections(s, ours.n) : walk.list;
    if (only) all = all.filter((e) => me[only as 'keep'][mark(row.id, me.find.by, e.path)]);
    const w = plain(q.trim());
    if (w) all = all.filter((e) => plain(say(e.node.o)).includes(w) || e.path.join('.') === q.trim());
    return short ? [...all].sort((a, b) => a.node.c - b.node.c) : all;
  });
  const sheets = $derived(Math.max(1, Math.ceil(list.length / LIMIT))), g = $derived(Math.min(sheet, sheets - 1));
  const cut = $derived(list.slice(g * LIMIT, g * LIMIT + LIMIT)), most = $derived(Math.max(1, ...list.map((e) => e.node.c)));
  const leaf = $derived(s ? (s.divisions[cut[0]?.node.d] ?? '') : '');
  const page = $derived(LEARNT.includes(row.group) ? 'learn' : 'read');
  const go = (o: Partial<typeof me.find>) => { Object.assign(me.find, o); sheet = 0; };
  const number = (e: Section) => (q.trim() || only ? e.path.join('.') : e.node.d ? (e.node.name ?? e.node.n) : '');
</script>

<Where {index} shakha={shakha.id} pick={(id) => { const k = index.vedas.flatMap((v) => v.shakhas).find((x) => x.id === id)!; q = ''; only = ''; go({ work: k.works[0].id, by: '', at: [] }); }} />
<main class="page">
  <div class="top">
    <div class="wrap works" role="group" aria-label="text">
      {#each works as w}<button class="b" class:on={w === row} aria-pressed={w === row} onclick={() => { q = ''; go({ work: w.id, by: '', at: [] }); }}><Sa w={w.name} />{#if w.en}<span class="mu en">&nbsp;{w.en}</span>{/if}</button>{/each}
    </div>
    <div class="row tools">
      <label class="row"><Icon name="find" size={22} /><input class="sa" aria-label="find by opening words" bind:value={q} oninput={() => (sheet = 0)} placeholder={say(ours && (sections(s!, ours.n)[0]?.node.o)).split(' ').slice(0, 2).join(' ') && t(say(sections(s!, ours!.n)[0].node.o).split(' ').slice(0, 2).join(' '))} /></label>
      <span class="row">
        <button class="i" class:on={only === 'keep'} aria-pressed={only === 'keep'} data-tip="kept" aria-label="kept" onclick={() => { only = only === 'keep' ? '' : 'keep'; sheet = 0; }}><Icon name="keep" /></button>
        <button class="i" class:on={only === 'heart'} aria-pressed={only === 'heart'} data-tip="by heart" aria-label="by heart" onclick={() => { only = only === 'heart' ? '' : 'heart'; sheet = 0; }}><Icon name="heart" /></button>
        <button class="i u lt" class:on={short} aria-pressed={short} data-tip="shortest first" aria-label="shortest first" onclick={() => (short = !short)}><Icon name="order" /></button>
      </span>
    </div>
  </div>
  {#if failed}
    <p class="mu" style="padding: 24px 0">This text could not be fetched. Look at the connection, and choose it again.</p>
  {:else if ours && s}
    <div class="two under">
      <section aria-label="divisions">
        {#if ours.schemes.length > 1}
          <div class="wrap ways" role="group" aria-label="way of dividing">
            {#each ours.schemes as x}<button class="b" class:on={x === s} aria-pressed={x === s} onclick={() => go({ by: x.k, at: [] })}><span class="sa">{Object.values(x.divisions).filter(Boolean).slice(0, x.k ? 3 : 2).map(t).join(' · ')}</span></button>{/each}
          </div>
        {/if}
        <Levels levels={walk.levels} pick={(d, k) => { q = ''; only = ''; go({ at: [...walk.levels.slice(0, d).map((l) => l.on), k] }); }} />
      </section>
      <section aria-label="sections">
        <div class="between" style="min-height: 44px">
          <Sa tag="p" w={leaf} size={16} mu />
          {#if sheets > 1}
            <span class="row">
              <button class="i" data-tip="earlier" aria-label="earlier" disabled={g === 0} onclick={() => (sheet = g - 1)}><Icon name="prev" size={24} /></button>
              <span class="sa mu" style="font-size: 16px">{t(String(g * LIMIT + 1))}–{t(String(g * LIMIT + cut.length))}</span>
              <button class="i lt" data-tip="later" aria-label="later" disabled={g === sheets - 1} onclick={() => (sheet = g + 1)}><Icon name="next" size={24} /></button>
            </span>
          {/if}
        </div>
        <ol class:double={cut.length > 8} style:--rows={Math.ceil(cut.length / 2)}>
          {#each cut as e (e.path.join('/'))}
            {@const k = mark(row.id, me.find.by, e.path)}
            <li class="row">
              <a href={address(page, row.id, e.path, me.find.by)}>
                <span class="sa mu num">{number(e) ? t(number(e)) : ''}</span>
                <span class="sa o">{t(say(e.node.o)) || '…'}</span>
                <span class="ln" role="img" aria-label="{e.node.c} {e.node.c === 1 ? 'passage' : 'passages'}" style:width="{Math.max(10, Math.round((100 * e.node.c) / most))}%" style:opacity={me.seen[k] ? 1 : .28}></span>
              </a>
              <button class="i lt" class:on={me.keep[k]} aria-pressed={!!me.keep[k]} data-tip="keep" aria-label="keep" onclick={() => flip(me.keep, k)}><Icon name="keep" size={22} /></button>
              <span class="h">{#if me.heart[k]}<span class="on lt" data-tip="by heart" role="img" aria-label="by heart"><Icon name="heart" size={20} /></span>{/if}</span>
            </li>
          {/each}
        </ol>
        {#if !cut.length}<p class="mu" style="padding: 24px 0" role="img" aria-label="nothing here"><Icon name="gap" size={40} /></p>{/if}
      </section>
    </div>
  {/if}
</main>

<style>
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 32px; }
  .works { gap: 0 30px; font-size: 18px; }
  .tools { gap: 4px; }
  label { gap: 6px; width: 230px; }
  label input { min-height: 44px; font-size: 18px; }
  .under { margin-top: 26px; }
  .ways { margin-bottom: 10px; gap: 0 22px; font-size: 17px; }
  ol { display: grid; gap: 0 56px; grid-template-columns: minmax(0, 620px); }
  ol.double { grid-auto-flow: column; grid-template-rows: repeat(var(--rows), auto); grid-template-columns: repeat(2, minmax(0, 1fr)); }
  li { min-height: 54px; min-width: 0; }
  li a { display: grid; grid-template-columns: minmax(38px, auto) minmax(0, 1fr) 110px; align-items: center; gap: 8px; flex: 1; min-width: 0; min-height: 48px; }
  .num { font-size: 16px; }
  .o { font-size: 20px; line-height: 2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .h { width: 22px; flex: none; }
  .h .on { display: flex; }
  @media (max-width: 1180px) { ol.double { grid-auto-flow: row; grid-template-rows: none; grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 860px) {
    .works { gap: 0 18px; font-size: 16px; }
    .tools { width: 100%; justify-content: space-between; }
    label { width: 200px; }
    .under { margin-top: 6px; }
    ol { grid-template-columns: minmax(0, 1fr); }
    li { min-height: 56px; }
    li a { grid-template-columns: minmax(30px, auto) minmax(0, 1fr) 56px; }
    .o { font-size: 18px; }
  }
</style>
