<script lang="ts">
  import { index } from '$lib/data';
  import Finder from '$lib/Finder.svelte';
  import Lost from '$lib/Lost.svelte';
</script>

{#await index() then i}<Finder index={i} />{:catch}<Lost />{/await}
