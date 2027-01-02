<script lang="ts">
  /** The Vedas, and the śākhās of the one chosen. */
  import type { Index } from './types';
  import Sa from './Sa.svelte';
  let { index, shakha, pick, vedanga = false }: { index: Index; shakha: string; pick: (id: string) => void; vedanga?: boolean } = $props();
  const vedas = $derived(index.vedas.filter((v) => v.id !== 'vedanga' || vedanga || shakha.startsWith('vedanga/')));
  const veda = $derived(vedas.find((v) => shakha.startsWith(v.id + '/')) ?? vedas[0]);
</script>

<div class="where">
  <div class="wrap v" role="group" aria-label="veda">
    {#each vedas as v}<button class="b" class:on={v === veda} aria-pressed={v === veda} onclick={() => pick(v.shakhas[0].id)}><Sa w={v.name} /></button>{/each}
  </div>
  <div class="wrap s" role="group" aria-label="śākhā">
    {#each veda.shakhas as s}<button class="b" class:on={s.id === shakha} aria-pressed={s.id === shakha} onclick={() => pick(s.id)}>{#if s.name}<Sa w={s.name} />{:else}<span>{s.en}</span>{/if}</button>{/each}
  </div>
</div>

<style>
  .where { max-width: var(--wide); margin: 0 auto; padding: 18px var(--pad) 0; }
  .wrap { gap: 0 34px; }
  .v { font-size: 21px; }
  .s { font-size: 17px; margin-top: 2px; padding-bottom: 8px; border-bottom: 1px solid var(--rule-2); }
  @media (max-width: 860px) { .where { padding-top: 14px; } .wrap { gap: 0 18px; } .v { font-size: 18px; } .s { font-size: 16px; } }
</style>
