<script lang="ts">
  import Go from '$lib/Go.svelte';
  import Learn from '$lib/Learn.svelte';
</script>

<Go>{#snippet children(h)}<Learn {h} />{/snippet}</Go>
