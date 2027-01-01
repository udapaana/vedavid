<script lang="ts">
  /** Where one is: the śākhā, the text, the section, and its neighbours. */
  import { index, address } from './data';
  import { cited, type Here } from './here';
  import { me } from './me.svelte';
  import { t } from './tongue.svelte';
  import Icon from './Icon.svelte';
  import Sa from './Sa.svelte';
  import type { Snippet } from 'svelte';
  let { h, page, size = 22, children }: { h: Here; page: 'learn' | 'read' | 'review'; size?: number; children?: Snippet } = $props();
  const shakha = $derived(h.c.id.split('/').slice(0, 2).join('/'));
  const nums = $derived(cited(h.way).map((x) => (/^[\d-]+$/.test(x) ? x : ` ${x} `)).join('.').replace(/\s*\.?\s+\.?\s*/g, ' ').trim());
</script>

<div>
  <div class="between">
    <a class="up mu" href="/" aria-label="back to the sections" onclick={() => (me.find = { work: h.c.id, by: h.by, at: h.path.slice(0, -1) })}><Icon name="up" size={15} />{#await index() then ix}{@const s = ix.vedas.flatMap((v) => v.shakhas).find((x) => x.id === shakha)}{#if s?.name}<Sa w={s.name} size={16} />{:else}<span>{s?.en}</span>{/if}{/await}</a>
    <span class="row">{@render children?.()}</span>
  </div>
  <div>
    <div class="row">
      <h1 class="sa" style:font-size="{size}px">{t(h.c.name)}{#if nums}{' '}<span style="white-space: nowrap">{t(nums)}</span>{/if}</h1>
      <span class="row near">
        {#if h.before}<a class="i dn" data-tip="the section before" aria-label="the section before" href={address(page, h.c.id, h.before.path, h.by)}><Icon name="prev" size={17} /></a>{/if}
        {#if h.after}<a class="i dn" data-tip="the next section" aria-label="the next section" href={address(page, h.c.id, h.after.path, h.by)}><Icon name="next" size={17} /></a>{/if}
      </span>
    </div>
  </div>
</div>

<style>
  .up { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; }
  h1 { line-height: 1.5; overflow-wrap: anywhere; }
  .near { margin-left: 4px; flex: none; }
  .near .i { min-width: 40px; }
</style>
