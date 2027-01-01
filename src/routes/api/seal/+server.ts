import { error, json } from '@sveltejs/kit';
import { db, field, now, pandita, WORK } from '$lib/server/store';

async function read({ request, platform, cookies }: { request: Request; platform: unknown; cookies: import('@sveltejs/kit').Cookies }) {
  const o = (await request.json().catch(() => error(400, 'Nothing could be read in what was sent.'))) as Record<string, unknown>;
  const d = await db(platform), me = await pandita(d, cookies);
  if (!me) error(403, 'Only an invited paṇḍita sets a seal.');
  const work = field(o, 'work', 120), passage = field(o, 'passage', 80), layer = field(o, 'layer', 20), reading = Number(o.reading ?? 0);
  if (!WORK.test(work) || !Number.isInteger(reading) || reading < 0) error(400, 'No such place.');
  return { d, me, work, passage, layer, reading };
}
/** A seal: on a suggested reading, or (reading 0) on the text as it stands. */
export async function POST(e) {
  const { d, me, work, passage, layer, reading } = await read(e);
  if (reading && !(await d.prepare('SELECT 1 AS x FROM reading WHERE id = ? AND work = ? AND passage = ? AND layer = ?').bind(reading, work, passage, layer).first())) error(404, 'No such reading.');
  await d.prepare('INSERT OR IGNORE INTO seal (work, passage, layer, reading, pandita, made) VALUES (?, ?, ?, ?, ?, ?)').bind(work, passage, layer, reading, me.id, now()).run();
  return json({});
}
export async function DELETE(e) {
  const { d, me, work, passage, layer, reading } = await read(e);
  await d.prepare('DELETE FROM seal WHERE work = ? AND passage = ? AND layer = ? AND reading = ? AND pandita = ?').bind(work, passage, layer, reading, me.id).run();
  return json({});
}
