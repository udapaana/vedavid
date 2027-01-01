/** What readers send and what paṇḍitas read, in Cloudflare's D1. Without the binding "DB" the site stands, and nothing can be sent. */
import { error, type Cookies } from '@sveltejs/kit';

interface Statement { bind(...v: unknown[]): Statement; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { last_row_id: number; changes: number } }> }
export interface Db { prepare(q: string): Statement; batch(s: Statement[]): Promise<unknown> }

const TABLES = [
  'CREATE TABLE IF NOT EXISTS pandita (id INTEGER PRIMARY KEY, name TEXT NOT NULL, shakha TEXT NOT NULL, letter TEXT, until INTEGER, session TEXT, came INTEGER, made INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS reading (id INTEGER PRIMARY KEY, work TEXT NOT NULL, passage TEXT NOT NULL, layer TEXT NOT NULL, word INTEGER NOT NULL, was TEXT NOT NULL, reading TEXT NOT NULL, ground TEXT NOT NULL, pandita INTEGER, made INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS reading_work ON reading (work, passage)',
  // reading 0: the text is right as it stands
  'CREATE TABLE IF NOT EXISTS seal (work TEXT NOT NULL, passage TEXT NOT NULL, layer TEXT NOT NULL, reading INTEGER NOT NULL DEFAULT 0, pandita INTEGER NOT NULL, made INTEGER NOT NULL, PRIMARY KEY (work, passage, layer, reading, pandita))'
];
let made = false;
export async function db(platform: unknown): Promise<Db> {
  const d = (platform as { env?: { DB?: Db } } | undefined)?.env?.DB;
  if (!d) error(503, 'There is nowhere to keep this yet.');
  if (!made) { await d.batch(TABLES.map((q) => d.prepare(q))); made = true; }
  return d;
}
export const now = () => Math.floor(Date.now() / 1000);
export const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const token = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

export interface Pandita { id: number; name: string; shakha: string }
export async function pandita(d: Db, cookies: Cookies): Promise<Pandita | null> {
  const s = cookies.get('pandita');
  return s ? d.prepare('SELECT id, name, shakha FROM pandita WHERE session = ?').bind(await hash(s)).first<Pandita>() : null;
}
/** Only the one who keeps the site invites. The key is the secret INVITE_KEY. */
export async function keeper(platform: unknown, request: Request) {
  const key = (platform as { env?: { INVITE_KEY?: string } } | undefined)?.env?.INVITE_KEY;
  if (!key) error(503, 'The site has no key for inviting yet.');
  if ((await hash(request.headers.get('x-key') ?? '')) !== (await hash(key))) error(403, 'That is not the key.');
}
/** A field of what was sent: a string, and not too long. */
export function field(o: Record<string, unknown>, k: string, most: number, need = true): string {
  const v = typeof o[k] === 'string' ? (o[k] as string).trim() : '';
  if ((need && !v) || v.length > most) error(400, `"${k}" is ${v ? 'too long' : 'wanting'}.`);
  return v;
}
export const WORK = /^[a-z-]+\/[a-z-]+\/[a-z0-9-]+$/;
