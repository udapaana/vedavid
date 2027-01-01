<script lang="ts">
  import Go from '$lib/Go.svelte';
  import Read from '$lib/Read.svelte';
</script>

<Go>{#snippet children(h)}<Read {h} />{/snippet}</Go>
