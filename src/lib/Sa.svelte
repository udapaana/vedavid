<script lang="ts">
  /** A Sanskrit word of ours, or an English one among them: the font tells them apart. */
  import { t } from './tongue.svelte';
  let { w, tag = 'span', size, mu = false }: { w: string; tag?: string; size?: number; mu?: boolean } = $props();
  const ENGLISH = new Set(['number', 'sentence', 'section', 'paragraph', 'part', 'half', 'extract', 'text with its words analysed', '–']);
  const en = $derived(ENGLISH.has(w));
</script>

<svelte:element this={tag} class={en ? 'en' : 'sa'} class:mu style:font-size={size ? size + 'px' : undefined} lang={en ? undefined : 'sa'}>{en ? w : t(w)}</svelte:element>
