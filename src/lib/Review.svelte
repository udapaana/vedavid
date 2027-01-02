<script lang="ts">
  /** To read a passage against the other copies of the same text, and to say where it is wrong. */
  import { page } from '$app/state';
  import { align, wordsOf } from './compare';
  import { entries } from './data';
  import type { Here } from './here';
  import type { Edition, Entry } from './types';
  import { me, type Unsent } from './me.svelte';
  import { send } from './send';
  import { t } from './tongue.svelte';
  import Icon from './Icon.svelte';
  import Place from './Place.svelte';
  import Sa from './Sa.svelte';
  import Said from './Said.svelte';
  import Text from './Text.svelte';
  let { h }: { h: Here } = $props();

  const NAMES: Record<string, string> = { samhita: 'saṃhitā', pada: 'pada', gana: 'gāna', text: 'text' };
  const layers = $derived(Object.keys(h.c.layers)), asked = page.url.searchParams.get('layer');
  let layer = $state(asked && asked in h.c.layers ? asked : Object.keys(h.c.layers)[0]);
  let i = $state(Math.max(0, h.ps.findIndex((x) => x.p.id === page.url.searchParams.get('p'))));
  const p = $derived(h.ps[i].p), l = $derived(p.l[layer]), ours = $derived(l?.edition ? h.c.editions[l.edition] : undefined);
  const text = $derived(l?.text && ours ? wordsOf(l.text, ours.script) : []);

  let got = $state.raw<Record<string, Record<string, Entry[]>>>({}), failed = $state(false);
  const others = $derived(Object.entries(h.c.editions).filter(([k, e]) => e.layer === layer && e.in && k !== l?.edition));
  $effect(() => { Promise.all(others.map(async ([k]) => [k, await entries(h.c, 'e', k, h.ps.map((x) => x.at))] as const)).then((x) => { got = { ...got, ...Object.fromEntries(x) }; failed = false; }, () => (failed = true)); });
  interface Copy { k: string; e: Edition; words: string[]; fixed: boolean; a: ReturnType<typeof align> }
  const copies: Copy[] = $derived(others.flatMap(([k, e]) => {
    const row = got[k]?.[p.id] ?? h.way.toReversed().map((n) => n.id && got[k]?.[n.id]).find(Boolean);
    const words = (row || []).flatMap((r) => wordsOf(r.text ?? '', e.script));
    return words.length && text.length ? [{ k, e, words, fixed: e.script === 'iast' && !!e.accents, a: align(text, words, !!ours?.accents && e.accents === ours.accents && e.script !== 'iast' && ours.script !== 'iast') }] : [];
  }));
  const differ = $derived(text.map((_, n) => copies.some((c) => c.a?.differs[n])));
  const scan = $derived(h.c.beside && Object.entries(h.c.beside).find(([, b]) => b.kind === 'image')?.[0]);
  let image = $state.raw<Record<string, Entry[]>>({});
  $effect(() => { if (scan) entries(h.c, 'c', scan, h.ps.map((x) => x.at)).then((x) => (image = x), () => {}); });
  const pageOf = $derived(image[p.id]?.find((x) => x.item && x.item_page));

  let word = $state(-1), mine = $state(''), why = $state(''), said = $state(''), busy = $state(false);
  const choose = (n: number) => { i = n; word = -1; mine = ''; why = ''; said = ''; };

  interface State { me: { name: string; shakha: string } | null; seals: { passage: string; layer: string; reading: number; n: number; mine: number }[]; open: { passage: string; layer: string; n: number }[]; readings: { id: number; passage: string; layer: string; word: number; was: string; reading: string; ground: string; learned: number; mine: number }[] }
  let st = $state.raw<State>({ me: null, seals: [], open: [], readings: [] });
  const again = () => send<State>(`review?work=${h.c.id}`).then((x) => (st = x), () => {});
  async function sendKept() { for (const u of [...me.unsent]) { try { await send('reading', 'POST', u); me.unsent = me.unsent.filter((x) => JSON.stringify(x) !== JSON.stringify(u)); } catch { break; } } }
  $effect(() => { sendKept().then(again); });
  const seal = (id: string, reading = 0) => st.seals.find((x) => x.passage === id && x.layer === layer && x.reading === reading);
  const open = (id: string) => st.open.some((x) => x.passage === id && x.layer === layer) || me.unsent.some((u) => u.work === h.c.id && u.passage === id && u.layer === layer);
  const here_ = $derived(st.readings.filter((r) => r.passage === p.id && r.layer === layer));
  const tip = $derived.by(() => { const n = seal(p.id)?.n ?? 0; return n > 1 ? 'two paṇḍitas agree' : n ? 'one paṇḍita; a second is awaited' : open(p.id) ? 'suggested by a reader; no paṇḍita has read it' : 'no paṇḍita has read this'; });
  const kind = $derived(!text.length ? 'not held' : !copies.length ? 'one copy held' : differ.some(Boolean) ? 'the copies differ' : 'the copies agree');

  async function suggest(e: SubmitEvent) {
    e.preventDefault();
    if (!mine.trim() || word < 0 || busy) return;
    const u: Unsent = { work: h.c.id, passage: p.id, layer, word, was: text[word], reading: mine.trim(), ground: why.trim() };
    busy = true;
    try { await send('reading', 'POST', u); said = st.me ? 'sent; a second paṇḍita will read it' : 'sent; a paṇḍita will read it'; await again(); }
    catch (x) {
      if ((x as { status?: number }).status === 400) said = (x as Error).message;
      else { me.unsent = [...me.unsent, u]; said = 'The site cannot take it now. It is kept on this device, and will be sent when you come back.'; }
    }
    busy = false;
  }
  async function set(reading: number) {
    const on = seal(p.id, reading)?.mine;
    try { await send('seal', on ? 'DELETE' : 'POST', { work: h.c.id, passage: p.id, layer, reading }); said = on ? 'taken back' : reading ? 'agreed' : 'read, and left as it stands'; await again(); } catch (x) { said = (x as Error).message; }
  }
  const out = () => send('arrive', 'DELETE', {}).then(again);
</script>

<svelte:head><title>review {h.c.cite} {h.path.join('.')} · vedavid</title></svelte:head>

<main class="page two">
  <section aria-label="places to read">
    <Place {h} page="review" />
    <ul class="places">
      {#each h.ps as { p: x }, n (x.id)}{@const z = seal(x.id)?.n ?? 0}
        <li><button class="b" class:on={n === i} aria-pressed={n === i} aria-label="passage {x.n}{z ? ', read' : ''}" onclick={() => choose(n)}><span class="s" class:on={z > 0}><Icon name="seal" size={15} />{#if !z && open(x.id)}<span class="dot"></span>{/if}</span><span class="sa">{t(x.n)}</span></button></li>
      {/each}
    </ul>
  </section>
  <section class="main" aria-label="the passage">
    <div class="between">
      <div class="wrap" style="gap: 0 24px">{#if layers.length > 1}{#each layers as k}<button class="b" class:on={k === layer} aria-pressed={k === layer} onclick={() => { layer = k; word = -1; mine = ''; said = ''; }}><Sa w={NAMES[k] ?? k} size={18} /></button>{/each}{/if}</div>
      <span class="row lt" role="img" data-tip={tip} aria-label={tip} style="gap: 4px; min-height: 44px"><span class="s" class:on={(seal(p.id)?.n ?? 0) > 0}><Icon name="seal" size={24} />{#if !seal(p.id) && open(p.id)}<span class="dot"></span>{/if}</span><span class="s" class:on={(seal(p.id)?.n ?? 0) > 1}><Icon name="seal" size={24} /></span></span>
    </div>
    <p class="mu">{failed ? 'The other copies could not be fetched.' : kind}</p>
    <Said meta={l?.meta} names={h.c.said} script={ours?.script} part="over" />
    <div class="words wrap">{#each text as w, n}<button class="wd" class:sel={word === n} class:differ={differ[n]} aria-pressed={word === n} onclick={() => { word = word === n ? -1 : n; mine = ''; said = ''; }}><Text text={w} /></button>{/each}</div>
    <Said meta={l?.meta} names={h.c.said} script={ours?.script} n={p.n} part="under" />
    {#if word < 0}
      {#if text.length}<p class="row mu hint"><Icon name="mark" size={22} />{copies.length ? 'choose a word, to see it in each copy' : 'choose a word, to suggest another reading'}</p>{/if}
    {:else}
      <ul class="copies">
        <li><button onclick={() => (mine = t(text[word]))}><Icon name="mark" size={24} /><span class="cp"><span class="big"><Text text={text[word]} /></span><span class="mu">{ours?.title}</span></span></button></li>
        {#each copies as c (c.k)}{@const at = c.a?.at[word]}
          <li class:same={c.a && !c.a.differs[word]}><button disabled={!at?.length} onclick={() => (mine = c.fixed ? at!.join(' ') : t(at!.join(' ')))}><Icon name="mark" size={24} /><span class="cp"><span class="big">{#if !c.a}<span class="mu en">too long to set beside it</span>{:else if at?.length}<Text text={at.join(' ')} fixed={c.fixed} />{:else}<span class="mu en">nothing here</span>{/if}</span><span class="mu">{c.e.title}</span></span></button></li>
        {/each}
      </ul>
      <form onsubmit={suggest}>
        <label><Icon name="brush" size={24} /><input class="sa" aria-label="your reading" bind:value={mine} maxlength="400" style="font-size: 22px" /></label>
        <label><Icon name="texts" size={24} /><input aria-label="ground for it" bind:value={why} maxlength="1000" placeholder="a rule, a book, a teacher" /></label>
        <button class="i rt" data-tip="suggest this reading" aria-label="suggest this reading" disabled={!mine.trim() || busy}><Icon name="take" size={32} /></button>
      </form>
    {/if}
    <p role="status" class="mu" style="min-height: 28px">{said}</p>
    {#if pageOf}<a class="b" href="{pageOf.item}/page/n{pageOf.item_page! - 1}" target="_blank" rel="noreferrer" style="gap: 10px"><Icon name="print" size={22} />the page of the printed book</a>{/if}
    {#if st.me}
      {#each here_ as r (r.id)}{@const z = seal(p.id, r.id)}
        <div class="sug"><p class="row" style="gap: 12px; flex-wrap: wrap"><Text text={r.was} /><Icon name="take" size={20} /><span class="big"><Text text={r.reading} /></span></p>{#if r.ground}<p class="mu">{r.ground}</p>{/if}
          <button class="i rt" class:on={z?.mine} data-tip={z?.mine ? 'take it back' : 'agree, and set your seal'} aria-label="agree, and set your seal" onclick={() => set(r.id)}><Icon name="seal" size={28} /></button><span class="mu">{z ? z.n : ''}</span></div>
      {/each}
      <div class="row" style="gap: 10px; margin-top: 14px">
        <button class="i rt" class:on={seal(p.id)?.mine} aria-pressed={!!seal(p.id)?.mine} data-tip="the text is right as it stands" aria-label="the text is right as it stands" onclick={() => set(0)}><Icon name="tick" size={30} /></button>
        <button class="b" data-tip="sign out" onclick={out} style="gap: 10px"><span class="on"><Icon name="seal" size={22} /></span><Sa w="paṇḍita" /> {st.me.name}</button>
      </div>
    {/if}
  </section>
</main>

<style>
  .places { margin-top: 14px; display: grid; grid-template-columns: repeat(3, 1fr); max-height: 62vh; overflow-y: auto; }
  .places .b { gap: 10px; font-size: 18px; padding-right: 8px; }
  .s { position: relative; display: inline-flex; }
  .dot { position: absolute; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px 0 0 -2.5px; border-radius: 50%; background: var(--fire); }
  .main { max-width: 860px; }
  .words { gap: 4px .42em; margin-top: 18px; font-size: 27px; }
  .wd { min-height: 44px; border-bottom: 3px solid transparent; }
  .wd.differ { border-bottom: 2px dotted var(--faint); }
  .wd.sel { color: var(--fire); border-bottom: 3px solid var(--fire); }
  .hint { gap: 12px; margin-top: 24px; }
  .copies { margin-top: 26px; max-width: 660px; }
  .copies button { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: center; gap: 12px; width: 100%; min-height: 56px; }
  .same { color: var(--faint); }
  .cp { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 20px; }
  .cp .mu { font-size: 16px; }
  .big { font-size: 24px; }
  form { max-width: 660px; margin-top: 10px; }
  label { display: flex; align-items: center; gap: 16px; margin-top: 8px; }
  .sug { margin-top: 18px; max-width: 660px; }
  @media (max-width: 860px) {
    .places { grid-template-columns: repeat(5, 1fr); max-height: 148px; margin-top: 4px; }
    .words { font-size: 21px; } .big { font-size: 21px; }
  }
</style>
