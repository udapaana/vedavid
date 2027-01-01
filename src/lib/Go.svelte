<script lang="ts">
  /** Fetches the section that the address names, and hands it on. */
  import { page } from '$app/state';
  import { here, type Here } from './here';
  import { mark, me } from './me.svelte';
  import Lost from './Lost.svelte';
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet<[Here]> } = $props();
  const way = $derived(page.params.way ?? ''), by = $derived(page.url.searchParams.get('by'));
  let h = $state.raw<Here>(), failed = $state(false);
  $effect(() => {
    const a = way, b = by;
    failed = false;
    here(a, b).then((x) => {
      if (a !== way || b !== by) return;
      h = x;
      me.last = `/${x.c.id}${x.path.map((p) => '/' + encodeURIComponent(p)).join('')}${x.by ? '?by=' + x.by : ''}`;
      me.seen[mark(x.c.id, x.by, x.path)] = 1;
    }, () => (failed = true));
  });
</script>

{#if failed}<Lost />{:else if h}{#key h}{@render children(h)}{/key}{/if}
