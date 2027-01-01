import { redirect } from '@sveltejs/kit';
import { me } from '$lib/me.svelte';
/** To a text's divisions: the finding page, with that text chosen. */
export function load({ params }) {
  me.find = { work: `${params.veda}/${params.shakha}/${params.work}`, by: '', at: [] };
  redirect(307, '/');
}
