<script lang="ts">
  /** All that is kept or known by heart, in every Veda, each by its own text; and the day it was last recited. */
  import { address, index } from '$lib/data';
  import { cited, here } from '$lib/here';
  import { lines, readCut, readPart, tabs, units, within } from '$lib/layers';
  import { flip, last, me, today } from '$lib/me.svelte';
  import { t } from '$lib/tongue.svelte';
  import Icon from '$lib/Icon.svelte';
  import Sa from '$lib/Sa.svelte';

  interface Row { key: string; num: string; words: string; href: string; gone?: boolean }
  /** work@way of dividing/its divisions|pāṭha|passages|piece */
  async function row(key: string): Promise<Row> {
    const i = key.indexOf('|'), at = i < 0 ? key : key.slice(0, i), p = readPart(i < 0 ? null : key.slice(i + 1));
    const [v, s, w, ...path] = at.split('/'), [work, by = ''] = w.split('@'), id = `${v}/${s}/${work}`;
    const href = address('learn', id, path.filter(Boolean), by, p ? { part: key.slice(i + 1) } : {});
    try {
      const h = await here([id, ...path.filter(Boolean).map(encodeURIComponent)].join('/'), by || null);
      if (h.path.join('/') !== path.filter(Boolean).join('/')) throw 0;
      const all = tabs(h.c), us = (await units(h, all.find((x) => x.k === p?.k) ?? all[0])).slice(p?.a ?? 0, (p?.b ?? 0) + 1), cut = readCut(p?.cut);
      const ls = lines(us), ws = ls.flatMap((l, n) => l.ws.filter((_, m) => (cut ? within(cut, n, m) : !l.aside)));
      const words = ws.slice(0, 8).map((x) => x.filter((c) => c.k === 'text').map((c) => c.t).join('')).join(' ');
      return { key, num: cited(h.way).join('.') + (p && us[0] ? ` · ${us[0].label}` : ''), words, href };
    } catch { return { key, num: path.join('.'), words: '', href, gone: true }; }
  }
  const keys = [...new Set([...Object.keys(me.keep), ...Object.keys(me.heart)])];
  const work = (k: string) => k.split('|')[0].split('/').slice(0, 3).join('/').split('@')[0];
  const load = index().then(async (ix) => {
    const order = ix.vedas.flatMap((v) => v.shakhas.map((s) => ({ v: v.name, s, works: s.works.filter((w) => keys.some((k) => work(k) === w.id)) }))).filter((x) => x.works.length);
    return Promise.all(order.map(async ({ v, s, works }) => ({ v, s, works: await Promise.all(works.map(async (w) => ({ w, rows: (await Promise.all(keys.filter((k) => work(k) === w.id).map(row))).sort((a, b) => a.num.localeCompare(b.num, 'en', { numeric: true })) }))) })));
  });
  function when(day: string) {
    if (!day) return '';
    const n = Math.round((Date.parse(today()) - Date.parse(day)) / 864e5);
    return n <= 0 ? 'today' : n === 1 ? 'yesterday' : new Date(day + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(day.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) }).toLowerCase();
  }
</script>

<svelte:head><title>kept · vedavid</title></svelte:head>

<main class="page">
  {#await load then groups}
    {#each groups as { v, s, works } (s.id)}
      <section>
        <h2><span class="mu"><Sa w={v} size={16} /></span> {#if s.name}<Sa w={s.name} size={22} />{:else}{s.en}{/if}</h2>
        {#each works as { w, rows } (w.id)}
          <p class="mu work"><Sa w={w.name} size={16} />{#if w.en} <span class="en">{w.en}</span>{/if}</p>
          <ol>
            {#each rows as r (r.key)}
              {@const day = last(r.key)}
              <li>
                <a href={r.href}><span class="sa mu num">{t(r.num)}</span><span class="sa o">{#if r.gone}<span class="mu en">not found now</span>{:else}{t(r.words) || '…'}{/if}</span><span class="mu day" title={day && 'last recited'}>{when(day)}</span></a>
                <button class="i" class:on={me.keep[r.key]} aria-pressed={!!me.keep[r.key]} data-tip="kept" aria-label="kept" onclick={() => flip(me.keep, r.key)}><Icon name="keep" size={22} /></button>
                <button class="i lt" class:on={me.heart[r.key]} aria-pressed={!!me.heart[r.key]} data-tip="known by heart" aria-label="known by heart" onclick={() => flip(me.heart, r.key)}><Icon name="heart" size={22} /></button>
              </li>
            {/each}
          </ol>
        {/each}
      </section>
    {:else}
      <p class="row mu none"><Icon name="keep" size={30} />What you keep will be here.</p>
    {/each}
  {:catch}<p class="mu">This could not be fetched. Look at the connection, and open the page again.</p>{/await}
</main>

<style>
  .page { max-width: 1000px; }
  section { margin-bottom: 34px; }
  .work { margin-top: 8px; }
  li { display: flex; align-items: center; border-top: 1px solid var(--rule); }
  a { display: grid; grid-template-columns: minmax(96px, auto) minmax(0, 1fr) auto; align-items: center; gap: 14px; flex: 1; min-width: 0; min-height: 52px; }
  .num { font-size: 16px; }
  .o { font-size: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .day { font-size: 15px; white-space: nowrap; }
  .none { gap: 14px; min-height: 120px; }
  @media (max-width: 860px) {
    a { grid-template-columns: minmax(0, 1fr) auto; gap: 0 10px; padding: 6px 0; }
    .num { grid-column: 1; font-size: 15px; line-height: 1.5; } .o { grid-column: 1 / -1; grid-row: 2; font-size: 18px; } .day { grid-column: 2; grid-row: 1; font-size: 14px; }
  }
</style>
