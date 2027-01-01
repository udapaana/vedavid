import { error, json } from '@sveltejs/kit';
import { db, pandita, WORK } from '$lib/server/store';

/** What has been read of a work. What readers suggest is shown to invited paṇḍitas alone; others see that something was suggested. */
export async function GET({ url, platform, cookies }) {
  const work = url.searchParams.get('work') ?? '';
  if (!WORK.test(work)) error(400, 'No such text.');
  const d = await db(platform), me = await pandita(d, cookies);
  const seals = (await d.prepare('SELECT passage, layer, reading, COUNT(*) AS n, MAX(pandita = ?) AS mine FROM seal WHERE work = ? GROUP BY passage, layer, reading').bind(me?.id ?? 0, work).all()).results;
  const open = (await d.prepare('SELECT passage, layer, COUNT(*) AS n FROM reading WHERE work = ? GROUP BY passage, layer').bind(work).all()).results;
  const readings = me ? (await d.prepare('SELECT id, passage, layer, word, was, reading, ground, pandita IS NOT NULL AS learned, pandita = ? AS mine FROM reading WHERE work = ? ORDER BY id').bind(me.id, work).all()).results : [];
  return json({ me: me && { name: me.name, shakha: me.shakha }, seals, open, readings }, { headers: { 'cache-control': 'private, no-store' } });
}
