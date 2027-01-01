<script lang="ts">
  /** For the one who keeps the site: to invite a paṇḍita. The letter goes from one's own mail, and no address is kept here. */
  import { index } from '$lib/data';
  import { send } from '$lib/send';
  import Icon from '$lib/Icon.svelte';
  import Sa from '$lib/Sa.svelte';
  interface Row { id: number; name: string; shakha: string; came: number }
  let key = $state(sessionStorage.getItem('key') ?? ''), known = $state(false), rows = $state<Row[]>([]), name = $state(''), mail = $state(''), shakha = $state('taittirīya'), said = $state(''), link = $state('');
  const list = async () => { try { rows = await send<Row[]>('invite', 'GET', undefined, key); known = true; sessionStorage.setItem('key', key); said = ''; } catch (e) { said = (e as Error).message; } };
  if (key) list();
  async function invite(id?: number, whose = shakha) {
    try {
      link = (await send<{ link: string }>('invite', 'POST', id ? { id } : { name, shakha }, key)).link;
      said = 'The link serves once, within seven days. It is shown here only now.';
      const body = `You are invited to read the ${whose} texts of vedavid as a paṇḍita, and to correct them where they are wrong.\n\n${link}\n\nThe link is yours alone. It serves once, within seven days.`;
      location.href = `mailto:${encodeURIComponent(id ? '' : mail)}?subject=${encodeURIComponent('vedavid')}&body=${encodeURIComponent(body)}`;
      name = ''; mail = ''; await send<Row[]>('invite', 'GET', undefined, key).then((x) => (rows = x));
    } catch (e) { said = (e as Error).message; }
  }
  const drop = async (id: number) => { try { await send('invite', 'DELETE', { id }, key); await list(); said = 'The invitation is withdrawn.'; } catch (e) { said = (e as Error).message; } };
</script>

<main class="page" style="max-width: 760px; margin: 0 auto">
  <h1><Sa w="paṇḍita" size={24} /></h1>
  {#if !known}
    <form class="row" onsubmit={(e) => { e.preventDefault(); list(); }}><input type="password" aria-label="the key of the site" placeholder="the key of the site" bind:value={key} autocomplete="off" /><button class="i lt" data-tip="enter" aria-label="enter" disabled={!key}><Icon name="take" size={30} /></button></form>
  {:else}
    <form onsubmit={(e) => { e.preventDefault(); invite(); }}>
      <input aria-label="name" placeholder="name" bind:value={name} maxlength="80" />
      <div class="row"><input type="email" aria-label="address" placeholder="address, for your own mail; it is not kept here" bind:value={mail} /><button class="i lt" data-tip="write the letter" aria-label="write the letter" disabled={!name.trim()}><Icon name="letter" size={28} /></button></div>
      <div class="wrap" role="group" aria-label="śākhā" style="gap: 0 22px">{#await index() then ix}{#each ix.vedas.filter((v) => v.id !== 'vedanga').flatMap((v) => v.shakhas) as s}<button type="button" class="b" class:on={shakha === s.name} aria-pressed={shakha === s.name} onclick={() => (shakha = s.name!)}><Sa w={s.name!} /></button>{/each}{/await}</div>
    </form>
  {/if}
  <p role="status" class="mu" style="min-height: 28px">{said}</p>
  {#if link}<p style="overflow-wrap: anywhere">{link}</p>{/if}
  <ul>{#each rows as r (r.id)}<li class="row" style="gap: 20px; min-height: 60px"><span class:on={r.came} role="img" aria-label={r.came ? 'has come' : 'has not come yet'}><Icon name="seal" size={20} /></span><span style="flex: 1">{r.name}<br /><Sa w={r.shakha} size={16} mu /></span><button class="i" data-tip="a new letter" aria-label="a new letter" onclick={() => invite(r.id, r.shakha)}><Icon name="letter" /></button><button class="i lt" data-tip="withdraw the invitation" aria-label="withdraw the invitation" onclick={() => drop(r.id)}><Icon name="undo" /></button></li>{/each}</ul>
</main>
