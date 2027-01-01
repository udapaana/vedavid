<script lang="ts">
  /** A source's text, whole, with its own marks. */
  import { pieces, code } from './pieces';
  import { source, t } from './tongue.svelte';
  let { text, script = 'devanagari', fixed = false }: { text: string; script?: string; fixed?: boolean } = $props();
  const ps = $derived(pieces(source(text, script).replace(/[ \t]*\n(\s*\n)+/g, '\n').replace(/[ \t]{2,}/g, ' ').trim()));
  const say = (s: string) => (fixed ? s : t(s));
</script>

<span class="sa x" class:fixed lang="sa">{#each ps as p}{#if p.k === 'text'}{say(p.t)}{:else if p.k === 'strong'}<b>{say(p.t)}</b>{:else if p.k === 'letter'}<span class="letter">{say(p.t)}</span>{:else if p.k === 'sign'}<span class="sign" title={code(p.t)}>◦</span>{:else}<span class="note">{p.t}</span>{/if}{/each}</span>

<style>
  .x { white-space: pre-line; overflow-wrap: anywhere; }
  .fixed { font-family: 'Gentium Book Plus', Georgia, serif; }
  b { font-weight: 400; color: var(--fire); }
  :global(.letter) { font-size: .66em; color: var(--fire); vertical-align: .45em; }
  :global(.sign) { color: var(--fire); font-size: .7em; vertical-align: .5em; }
  :global(.note) { font: 400 13px/1 var(--english); color: var(--faint); vertical-align: .3em; }
</style>
