<script lang="ts">
  import Icon from './Icon.svelte';
  let { say = 'This could not be fetched. Look at the connection, and try again.' }: { say?: string } = $props();
</script>

<main class="page" style="display: grid; justify-items: start; gap: 14px"><Icon name="gap" size={40} /><p>{say}</p><a class="b" href="/">back to the sections</a></main>
