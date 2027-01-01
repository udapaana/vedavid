import { error, json } from '@sveltejs/kit';
import { db, hash, now, token } from '$lib/server/store';

/** The link of the letter serves once; after it, this device is known by its cookie. */
export async function POST({ request, platform, cookies }) {
  const o = (await request.json().catch(() => ({}))) as { letter?: unknown }, d = await db(platform);
  const h = await hash(String(o.letter ?? ''));
  const p = await d.prepare('SELECT id, name, shakha FROM pandita WHERE letter = ? AND until > ?').bind(h, now()).first<{ id: number; name: string; shakha: string }>();
  if (!p) error(403, 'This link has served already, or its week is over.');
  const s = token();
  const r = await d.prepare('UPDATE pandita SET letter = NULL, until = NULL, session = ?, came = ? WHERE id = ? AND letter = ?').bind(await hash(s), now(), p.id, h).run();
  if (!r.meta.changes) error(403, 'This link has served already.');
  cookies.set('pandita', s, { path: '/', httpOnly: true, sameSite: 'lax', secure: true, maxAge: 400 * 86400 });
  return json({ name: p.name, shakha: p.shakha });
}
export async function DELETE({ cookies }) {
  cookies.delete('pandita', { path: '/' });
  return json({});
}
