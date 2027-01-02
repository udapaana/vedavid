<script lang="ts">
  /** What the source prints with a passage and is not the passage: above it, its title and seer; below it, the counts and numbers. */
  import type { Meta, Value } from './types';
  import Icon from './Icon.svelte';
  import Sa from './Sa.svelte';
  import Text from './Text.svelte';
  let { meta, names = {}, script = 'devanagari', n = '', part }: { meta?: Meta; names?: Record<string, string>; script?: string; n?: string; part: 'over' | 'under' } = $props();
  const TITLE = ['division', 'heading', 'invocation', 'ascription', 'title', 'name'], SEER = ['rishi', 'devata', 'chandas', 'alternative'];
  const SA: Record<string, string> = { rishi: 'ṛṣi', devata: 'devatā', chandas: 'chandas', anuvaka: 'anuvāka', matra: 'mātrā' };
  const list = (v: Value | Value[]) => (Array.isArray(v) ? v : [v]).map((x) => (typeof x === 'object' ? x : { value: x, verses: undefined, doubt: undefined }));
  const of = (ks: string[]) => ks.filter((k) => meta && k in meta).map((k) => ({ k, vs: list(meta![k]) }));
  const title = $derived(of(TITLE)), seer = $derived(of(SEER)), rest = $derived(of(Object.keys(meta ?? {}).filter((k) => !TITLE.includes(k) && !SEER.includes(k) && !(k === 'number' && String(meta![k]) === n))));      // the number of the passage is beside it already
  const label = (k: string) => (names[k] ?? k).toLowerCase();
</script>

{#snippet value(v: ReturnType<typeof list>[number])}{#if v.value !== true}<Text text={String(v.value)} {script} />{/if}{#if v.verses}<span class="of"> {v.verses}</span>{/if}{#if v.doubt}<span class="of" title="in doubt">?</span>{/if}{/snippet}

{#if part === 'over'}
  {#each title as x}{#each x.vs as v}<p class="mu over" class:name={x.k === 'name'}>{@render value(v)}</p>{/each}{/each}
  {#if seer.length}<p class="mu seer">{#each seer as x}<span>{#if SA[x.k]}<span class="lab"><Sa w={SA[x.k]} /></span>{:else}<span class="lab en">or</span>{/if} {#each x.vs as v, i}{i ? ', ' : ''}{@render value(v)}{/each}</span>{/each}</p>{/if}
{:else if rest.length}
  <details><summary class="i rt" data-tip="numbers and notes of the source" aria-label="numbers and notes of the source"><Icon name="order" size={17} /></summary>
    <dl class="mu">{#each rest as x}<div><dt class="en">{label(x.k)}</dt><dd>{#each x.vs as v, i}{i ? ', ' : ''}{@render value(v)}{/each}</dd></div>{/each}</dl>
  </details>
{/if}

<style>
  .over { font-size: 16px; padding-bottom: 4px; }
  .name { font-size: 19px; color: var(--ink); }
  .seer { display: flex; flex-wrap: wrap; gap: 0 20px; font-size: 16px; padding-bottom: 4px; }
  .lab { color: var(--faint); font-size: 14px; }
  .of { font: 400 13px/1 var(--english); color: var(--faint); }
  summary { list-style: none; cursor: pointer; color: var(--faint); width: 44px; justify-content: flex-start; }
  summary::-webkit-details-marker { display: none; }
  dl { font-size: 16px; padding-bottom: 8px; }
  dl div { display: grid; grid-template-columns: 190px minmax(0, 1fr); gap: 0 16px; padding: 2px 0; }
  dt { font-size: 14px; color: var(--faint); }
  @media (max-width: 860px) { dl div { grid-template-columns: minmax(0, 1fr); padding: 4px 0; } }
</style>
