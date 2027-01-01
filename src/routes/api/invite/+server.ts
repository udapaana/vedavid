import { json } from '@sveltejs/kit';
import { db, field, hash, keeper, now, token } from '$lib/server/store';

const WEEK = 7 * 86400;
export async function GET({ request, platform }) {
  await keeper(platform, request);
  const d = await db(platform);
  return json((await d.prepare('SELECT id, name, shakha, came IS NOT NULL AS came FROM pandita ORDER BY id DESC').all()).results, { headers: { 'cache-control': 'no-store' } });
}
/** A new invitation, or (with an id) a new letter to one already invited. The link is told once, here, and only its hash is kept. */
export async function POST({ request, platform, url }) {
  await keeper(platform, request);
  const o = (await request.json()) as Record<string, unknown>, d = await db(platform), secret = token(), h = await hash(secret), until = now() + WEEK;
  if (o.id) await d.prepare('UPDATE pandita SET letter = ?, until = ? WHERE id = ?').bind(h, until, Number(o.id)).run();
  else await d.prepare('INSERT INTO pandita (name, shakha, letter, until, made) VALUES (?, ?, ?, ?, ?)').bind(field(o, 'name', 80), field(o, 'shakha', 80), h, until, now()).run();
  return json({ link: `${url.origin}/arrive#${secret}` }, { status: 201 });
}
export async function DELETE({ request, platform }) {
  await keeper(platform, request);
  const o = (await request.json()) as Record<string, unknown>, d = await db(platform);
  await d.prepare('UPDATE pandita SET letter = NULL, session = NULL, came = NULL WHERE id = ?').bind(Number(o.id)).run();
  await d.prepare('DELETE FROM pandita WHERE id = ? AND NOT EXISTS (SELECT 1 FROM seal WHERE pandita = ?) AND NOT EXISTS (SELECT 1 FROM reading WHERE pandita = ?)').bind(Number(o.id), Number(o.id), Number(o.id)).run();
  return json({});
}
