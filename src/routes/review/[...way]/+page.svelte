<script lang="ts">
  import Go from '$lib/Go.svelte';
  import Review from '$lib/Review.svelte';
</script>

<Go>{#snippet children(h)}<Review {h} />{/snippet}</Go>
