<script lang="ts">
  import type { Index, WorkRow } from '$lib/types';
  import { address, bookAddress, index } from '$lib/data';
  import { me } from '$lib/me.svelte';
  import { t } from '$lib/tongue.svelte';
  import Icon from '$lib/Icon.svelte';
  import Lost from '$lib/Lost.svelte';
  import Sa from '$lib/Sa.svelte';
  import Where from '$lib/Where.svelte';

  const LEARNT = ['saṃhitā', 'gāna', 'brāhmaṇa', 'āraṇyaka, upaniṣad'], LIMIT = 9;
  let sheet = $state(0), who = $state('');
  const all = (i: Index) => i.vedas.flatMap((v) => v.shakhas);
  const TEACHERS = ['āpastamba', 'baudhāyana', 'bhāradvāja', 'hiraṇyakeśi', 'vaikhānasa', 'vādhūla', 'āgniveśya', 'mānava', 'maitrāyaṇīya', 'vārāha', 'kātyāyana'];
  const width = (n: number) => Math.max(6, Math.round((100 * Math.log(n + 1)) / Math.log(12000)));
  const open = (w: WorkRow) => `/find/${w.id}`;
</script>

<svelte:head><title>texts · vedavid</title></svelte:head>

{#await index() then ix}
  {@const s = all(ix).find((x) => x.id === me.texts.shakha) ?? all(ix)[0]}
  {@const groups = [...ix.groups.filter((g) => s.works.some((w) => w.group === g)), ...(s.books.length ? ['bhāṣya'] : [])]}
  {@const group = groups.includes(me.texts.group) ? me.texts.group : groups[0]}
  {@const works = s.works.filter((w) => w.group === group)}
  {@const teachers = group === 'kalpa' && works.length > 8 ? TEACHERS.filter((n) => works.some((w) => w.name.startsWith(n + ' '))) : []}
  {@const one = teachers.length > 1 ? (teachers.includes(who) ? who : teachers[0]) : ''}
  {@const rows = one ? works.filter((w) => w.name.startsWith(one + ' ') || (one === 'āpastamba' && !teachers.some((n) => w.name.startsWith(n + ' ')))) : works}
  {@const list = group === 'bhāṣya' ? s.books : rows}
  {@const g = Math.min(sheet, Math.max(0, Math.ceil(list.length / LIMIT) - 1))}
  {@const from = g * LIMIT}
  <Where index={ix} vedanga shakha={s.id} pick={(id) => { me.texts.shakha = id; sheet = 0; }} />
  <main class="page two">
    <section class="groups" aria-label="kinds of text">
      {#each groups as x}<button class="b" class:on={x === group} aria-pressed={x === group} onclick={() => { me.texts.group = x; sheet = 0; }}><Sa w={x} /></button>{/each}
      {#if s.wanting.length}<details class="want"><summary class="i rt" data-tip="not held" aria-label="what is not held"><Icon name="gap" size={28} /></summary><ul class="mu">{#each s.wanting as w}<li>{w}</li>{/each}</ul></details>{/if}
    </section>
    <section aria-label="texts">
      {#if one}<div class="wrap who" role="group" aria-label="whose kalpa">{#each teachers as n}<button class="b" class:on={n === one} aria-pressed={n === one} onclick={() => { who = n; sheet = 0; }}><Sa w={n} /></button>{/each}</div>{/if}
      <ul>
        {#if group === 'bhāṣya'}
          {#each s.books.slice(from, from + LIMIT) as b (b.work + b.k)}
            {@const of = s.works.find((w) => w.id === b.work)!}
            <li><a class="e" href={b.beside ? `/find/${b.work}` : bookAddress(b.work, b.k)}>
              <span class="w"><span class="nm"><Sa w={b.name} /> {#if b.en}<span class="mu en s">{b.en}</span>{/if}</span><span class="mu s">{#if b.name !== of.name}<Sa w={of.name} />{/if}</span></span>
              <span class="ln" role="img" aria-label="{b.n} {b.beside ? 'passages' : 'pages'}" style:width="{width(b.n)}%"></span>
              <span class="ac">{#if b.beside}<span class="i lt" data-tip="stands beside its text" role="img" aria-label="stands beside its text"><Icon name="print" size={22} /></span>{/if}</span></a></li>
          {/each}
        {:else}
          {#each rows.slice(from, from + LIMIT) as w (w.id)}
            <li><a class="e" href={open(w)}>
              <span class="w"><span class="nm"><Sa w={w.name} /> {#if w.en}<span class="mu en s">{w.en}</span>{/if}</span>
                <span class="mu s dv">{#each w.divisions as d, j}{#if j}<span>&emsp;|&emsp;</span>{/if}{#each d as x, k}{#if k}<span>&nbsp;· </span>{/if}<Sa w={x} />{/each}{/each}</span></span>
              <span class="ln" role="img" aria-label="{w.n} passages" style:width="{width(w.n)}%"></span>
              <span class="ac">{#if w.accented}<span class="i lt" data-tip="with svara" role="img" aria-label="with svara"><Icon name="svara" size={24} /></span>{/if}</span></a></li>
          {/each}
        {/if}
      </ul>
      {#if list.length > LIMIT}
        <div class="row" style="margin-top: 10px">
          <button class="i rt" data-tip="earlier" aria-label="earlier" disabled={g === 0} onclick={() => (sheet = g - 1)}><Icon name="prev" size={24} /></button>
          <span class="sa mu" style="font-size: 16px">{t(String(from + 1))}–{t(String(Math.min(list.length, from + LIMIT)))}</span>
          <button class="i" data-tip="later" aria-label="later" disabled={from + LIMIT >= list.length} onclick={() => (sheet = g + 1)}><Icon name="next" size={24} /></button>
        </div>
      {/if}
    </section>
  </main>
{:catch}<Lost />{/await}

<style>
  .groups { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; font-size: 19px; }
  .want summary { list-style: none; cursor: pointer; }
  .want summary::-webkit-details-marker { display: none; }
  .want li { font-size: 16px; padding: 4px 0; max-width: 300px; }
  .who { gap: 0 22px; margin-bottom: 12px; font-size: 17px; }
  .e { display: grid; grid-template-columns: minmax(0, 1fr) 150px 64px; align-items: center; gap: 24px; min-height: 72px; padding: 6px 0; border-top: 1px solid var(--rule); }
  .w { min-width: 0; }
  .nm { display: block; font-size: 21px; line-height: 1.5; }
  .nm :global(.sa) { line-height: 1.5; }
  .s { font-size: 16px; }
  .dv { font-size: 15px; }
  @media (max-width: 860px) {
    .groups { flex-flow: row wrap; gap: 0 18px; font-size: 17px; }
    .e { grid-template-columns: minmax(0, 1fr) 70px 44px; gap: 8px; min-height: 64px; }
    .nm { font-size: 20px; }
  }
</style>
