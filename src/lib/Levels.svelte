<script lang="ts">
  /** One row of numbers for each division above the lowest. */
  import Sa from './Sa.svelte';
  import { t } from './tongue.svelte';
  let { levels, pick }: { levels: { name: string; items: { k: string; label: string }[]; on: string }[]; pick: (depth: number, k: string) => void } = $props();
  const say = (s: string) => (/^[\d-]+$/.test(s) ? t(s) : s);
</script>

{#each levels as l, d}
  <div class="level">
    {#if l.name}<Sa tag="p" w={l.name} size={16} mu />{/if}
    <div class="wrap" role="group" aria-label={l.name || 'division'}>
      {#each l.items as x}
        <button class="n sa" class:wide={x.label.length > 4} class:on={x.k === l.on} aria-pressed={x.k === l.on} aria-label="{l.name} {x.label}" onclick={() => pick(d, x.k)}>{x.label === '–' ? '–' : say(x.label) === x.label ? t(x.label) : say(x.label)}</button>
      {/each}
    </div>
  </div>
{/each}

<style>
  .level { margin-bottom: 18px; }
  .wrap { margin-left: -10px; max-height: 264px; overflow-y: auto; }
  @media (max-width: 860px) { .level { margin-bottom: 6px; } .wrap { max-height: 176px; } }
</style>
