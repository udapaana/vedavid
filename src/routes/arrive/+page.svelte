<script lang="ts">
  import { me } from '$lib/me.svelte';
  import { send } from '$lib/send';
  import ink from '$lib/ink.json';
  import Icon from '$lib/Icon.svelte';
  import Sa from '$lib/Sa.svelte';
  let who = $state<{ name: string; shakha: string }>(), said = $state('');
  // the link is used when it is pressed, and not when a mail program looks at it
  const come = () => send<{ name: string; shakha: string }>('arrive', 'POST', { letter: location.hash.slice(1) }).then((x) => { who = x; history.replaceState(null, '', '/arrive'); }, (e) => (said = e.message));
</script>

<main class="page" style="display: grid; justify-items: center; text-align: center; padding-top: 80px; gap: 10px">
  <svg width="150" height="150" viewBox="0 0 200 200" aria-hidden="true"><path d={ink.enso} /></svg>
  <h1><Sa w="paṇḍita" size={27} /></h1>
  {#if who}
    <p>{who.name} · <Sa w={who.shakha} /></p>
    <a class="row go" href="/review{me.last}"><span class="on"><Icon name="seal" size={24} /></span>Begin to read</a>
    <p class="mu">This device will remember you.</p>
  {:else}
    <button class="row go" onclick={come}><Icon name="seal" size={24} />Come in</button>
  {/if}
  <p role="status" class="mu">{said}</p>
</main>

<style>.go { gap: 14px; min-height: 56px; font-size: 20px; border-bottom: 2px solid var(--fire); }</style>
