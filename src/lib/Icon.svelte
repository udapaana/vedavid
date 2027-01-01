<script lang="ts">
  import ink from './ink.json';
  let { name, size = 26 }: { name: keyof typeof ink.icons; size?: number } = $props();
  const d = $derived(ink.icons[name] as string[]);
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  {#if d[0]}<path d={d[0]} />{/if}
  {#if d[1]}<path class="fa" d={d[1]} />{/if}
  {#if d[2]}<path class="fu" d={d[2]} />{/if}
  {#if d[3]}<path class="fa" d={d[3]} />{/if}
</svg>

<style>
  svg { display: block; flex: none; fill: currentColor; }
  .fa { opacity: .3; }
  .fu { fill: none; }
  :global(.on) > svg .fu { fill: var(--fire); }
</style>
