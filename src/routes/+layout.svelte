<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import Icon from '$lib/Icon.svelte';
  import { me } from '$lib/me.svelte';
  import { ready, t } from '$lib/tongue.svelte';
  let { children } = $props();

  const loading = ready();
  let open = $state(false);
  const path = $derived(page.url.pathname);
  const at = $derived(/^\/(texts|read|bhashya)/.test(path) ? 'texts' : /^\/review/.test(path) ? 'review' : /^\/(invite|arrive)/.test(path) ? '' : /^\/kept/.test(path) ? 'kept' : 'find');

  // where there is no hover, a long press says what a thing is, and does nothing else
  let name = $state<{ s: string; x: number; y: number; below: boolean }>(), wait = 0, held = false, px = 0, py = 0;
  const still = () => { clearTimeout(wait); name = undefined; };
  function press(e: PointerEvent) {
    still(); held = false;
    if (e.pointerType === 'mouse') return;
    const el = (e.target as Element).closest?.<HTMLElement>('[data-tip]'); if (!el) return;
    px = e.clientX; py = e.clientY;
    wait = window.setTimeout(() => { const r = el.getBoundingClientRect(); held = true; name = { s: el.dataset.tip!, x: r.left + r.width / 2, y: r.top < 70 ? r.bottom + 8 : r.top - 8, below: r.top < 70 }; }, 420);
  }
  const moved = (e: PointerEvent) => { if (wait && Math.hypot(e.clientX - px, e.clientY - py) > 10) still(); };
  const swallow = (e: MouseEvent) => { if (held) { e.preventDefault(); e.stopPropagation(); held = false; } };
  const menu = (e: MouseEvent) => { if (held) e.preventDefault(); };
  /** Kept whole within the window. */
  function fit(el: HTMLElement) { const r = el.getBoundingClientRect(), w = document.documentElement.clientWidth; el.style.marginLeft = `${Math.max(0, 8 - r.left) - Math.max(0, r.right - w + 8)}px`; }

  const SCRIPTS = [['अ', 'devanāgarī'], ['a', 'roman'], ['అ', 'telugu']] as const;
  const NAV = $derived([['find', '/', 'find', 'find a section'], ['kept', '/kept', 'keep', 'what you keep, and know by heart'], ['texts', '/texts', 'texts', 'the texts'], ['review', `/review${me.last}`, 'brush', 'read and correct']] as const);
</script>

<svelte:head><title>vedavid</title></svelte:head>

<svelte:window onpointerdowncapture={press} onpointermove={moved} onpointerup={still} onpointercancel={still} onclickcapture={swallow} oncontextmenu={menu} onkeydown={(e) => { if (e.key === 'Escape') open = false; }} onclick={(e) => { if (open && !(e.target as Element).closest('.scripts')) open = false; }} />

<div class="z{me.z}">
  {#await loading}
    <header></header>
  {:then}
    <header class="between">
      <a class="sa home" href="/" aria-label="vedavid">{t('vedavid')}</a>
      <div class="row">
        <nav aria-label="main" class="row">
          {#each NAV as [k, href, icon, tip]}
            <a class="i u" class:on={at === k} class:lt={k === 'review'} {href} data-tip={tip} aria-label={tip} aria-current={at === k ? 'page' : undefined}><Icon name={icon} size={25} /></a>
          {/each}
        </nav>
        <div class="scripts">
          <button class="i lt g" data-tip="script" aria-label="script" aria-expanded={open} onclick={() => (open = !open)}>{SCRIPTS[me.z][0]}</button>
          {#if open}
            <div class="pop" role="group" aria-label="script">
              {#each SCRIPTS as [g, name], i}
                <button class="n g" class:on={me.z === i} aria-pressed={me.z === i} aria-label={name} onclick={() => { me.z = i as 0 | 1 | 2; open = false; }}>{g}</button>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    </header>
    {@render children()}
  {:catch}
    <main class="page"><p>The page could not be loaded whole. <button class="again" onclick={() => location.reload()}>Try again</button></p></main>
  {/await}
</div>

{#if name}{#key name}<p class="name" class:below={name.below} style:left="{name.x}px" style:top="{name.y}px" {@attach fit}>{name.s}</p>{/key}{/if}

<style>
  .name { position: fixed; z-index: 20; transform: translate(-50%, -100%); padding: 5px 12px; background: var(--ink); color: var(--paper); font-size: 16px; line-height: 1.35; white-space: nowrap; pointer-events: none; }
  .name.below { transform: translate(-50%, 0); }
  header { position: sticky; top: 0; z-index: 10; height: var(--head); padding: 0 max(var(--pad), calc((100vw - var(--wide)) / 2 + var(--pad))); background: rgba(255, 255, 255, .94); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border-bottom: 1px solid var(--rule-2); }
  .home { font-size: 22px; line-height: 1.5; color: var(--fire); }
  nav { gap: 10px; }
  nav .i { min-width: 48px; min-height: 52px; }
  nav .i:global(.on) { background-position: 50% 100%; }
  .scripts { position: relative; margin-left: 18px; }
  .g { font: 400 20px/1.2 devanagari, roman, telugu, serif; }
  .scripts > .g::before { content: ''; position: absolute; inset: 6px 4px; border: 1px solid var(--rule-2); }
  .pop { position: absolute; z-index: 8; right: 0; top: 50px; display: flex; gap: 6px; padding: 6px 10px; background: var(--paper); border: 1px solid var(--rule-2); }
  .again { border-bottom: 2px solid var(--fire); min-height: 44px; }
  @media (max-width: 860px) {
    header { padding: 0 10px 0 var(--pad); }
    .home { font-size: 20px; }
    nav, .scripts { gap: 0; margin-left: 2px; }
  }
</style>
