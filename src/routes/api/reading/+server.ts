import { error, json } from '@sveltejs/kit';
import { db, field, now, pandita, WORK } from '$lib/server/store';

/** A suggested reading, from anyone. From an invited paṇḍita it bears a seal at once. */
export async function POST({ request, platform, cookies }) {
  const o = (await request.json().catch(() => error(400, 'Nothing could be read in what was sent.'))) as Record<string, unknown>;
  const work = field(o, 'work', 120), passage = field(o, 'passage', 80), layer = field(o, 'layer', 20), was = field(o, 'was', 400, false), reading = field(o, 'reading', 400), ground = field(o, 'ground', 1000, false);
  const word = Number(o.word);
  if (!WORK.test(work) || !Number.isInteger(word) || word < 0 || word > 100000) error(400, 'No such place.');
  const d = await db(platform), me = await pandita(d, cookies);
  if (!me) {
    const late = await d.prepare('SELECT COUNT(*) AS n FROM reading WHERE pandita IS NULL AND made > ?').bind(now() - 3600).first<{ n: number }>();
    if ((late?.n ?? 0) >= 300) error(429, 'Too many were sent in this hour.');
  }
  const r = await d.prepare('INSERT INTO reading (work, passage, layer, word, was, reading, ground, pandita, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(work, passage, layer, word, was, reading, ground, me?.id ?? null, now()).run();
  const id = r.meta.last_row_id;
  if (me) await d.prepare('INSERT OR IGNORE INTO seal (work, passage, layer, reading, pandita, made) VALUES (?, ?, ?, ?, ?, ?)').bind(work, passage, layer, id, me.id, now()).run();
  return json({ id }, { status: 201 });
}
