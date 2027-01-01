import { entries } from './data';
import { words, type Cell } from './pieces';
import { source } from './tongue.svelte';
import type { Contents, Meta, Passage } from './types';
import type { Here } from './here';

export interface Tab { k: string; name: string; edition?: string }
const NAMES: Record<string, string> = { samhita: 'saṃhitā', pada: 'pada', krama: 'krama', jata: 'jaṭā', ghana: 'ghana', gana: 'gāna', text: 'text', analysed: 'text with its words analysed' };

/** The ways in which a text is recited: the layers of its passages, and the editions that hold a way the passages do not. */
export function tabs(c: Contents): Tab[] {
  const own = Object.keys(c.layers).map((k) => ({ k, name: NAMES[k] ?? c.layers[k].name.toLowerCase() }));
  const more = Object.entries(c.editions).filter(([, e]) => !(e.layer in c.layers) && e.in?.length)
    .map(([edition, e]) => ({ k: e.layer === 'krama' || e.layer === 'jata' || e.layer === 'ghana' ? e.layer : edition, name: NAMES[e.layer] ?? e.layer_name.toLowerCase(), edition }));
  const order = Object.keys(NAMES);
  return [...own, ...more.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k))];
}

export interface Unit { label: string; lines: { t: string; aside?: boolean }[]; script: string; state: string; title?: string; unsure?: boolean; meta?: Meta; p?: Passage }

/** The text of a section, one unit to recite after another. */
export async function units(h: Here, tab: Tab): Promise<Unit[]> {
  const { c, ps } = h;
  const split = (t: string, led = false) => { const l = t.split('\n').map((x) => x.trim()).filter(Boolean); return l.map((t, i) => ({ t, aside: led ? i === 0 && l.length > 1 : /^\(/.test(t) })); };
  if (!tab.edition) return ps.map(({ p }) => {
    const l = p.l[tab.k];
    return { label: p.n, lines: split(l?.text ?? ''), script: l?.edition ? c.editions[l.edition].script : 'devanagari', state: l?.state ?? 'missing', title: l?.beside?.title?.join(' '), unsure: l?.unconfirmed, meta: l?.meta, p };
  });
  const e = c.editions[tab.edition], got = await entries(c, 'e', tab.edition, ps.map((x) => x.at));
  const led = tab.k === 'jata' || tab.k === 'ghana';
  const out: Unit[] = ps.flatMap(({ p }) => (got[p.id] ?? []).map((r) => ({ label: p.n, lines: split(r.text ?? '', led), script: e.script, state: 'accented', p })));
  if (out.length) return out;
  // an edition that is divided no finer than the section has the whole of it in one piece, a line to a verse
  const whole = h.way.toReversed().map((n) => n.id && got[n.id]).find(Boolean);
  return whole ? whole.flatMap((r) => split(r.text ?? '')).map((l, i) => ({ label: String(i + 1), lines: [l], script: e.script, state: 'accented' })) : [];
}

export interface Line { ws: Cell[][]; aside?: boolean; starts?: boolean; of?: Unit }
/** Units as lines of words; `starts` is the line with which a unit's own words begin. */
export const lines = (us: Unit[]): Line[] => us.flatMap((u) => {
  const own = u.lines.length || !u.meta ? u.lines : [{ t: '' }], first = Math.max(0, own.findIndex((l) => !('aside' in l && l.aside)));
  return own.map((l: { t: string; aside?: boolean }, i) => ({ ws: words(source(l.t, u.script), u.script === 'iast'), aside: l.aside, starts: i === first, of: i === 0 && u.meta ? u : undefined }));
});

type Spot = [line: number, word: number];
/** A piece: from a word to a word of the lines shown. */
export interface Cut { a: Spot; b: Spot }
export const before = (x: Spot, y: Spot) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
export const within = (c: Cut, i: number, j: number) => !before([i, j], c.a) && !before(c.b, [i, j]);
export const write = (c: Cut) => `${c.a.join('.')}-${c.b.join('.')}`;
export function readCut(s?: string): Cut | undefined {
  const m = s?.match(/^(\d+)\.(\d+)-(\d+)\.(\d+)$/);
  return m ? { a: [+m[1], +m[2]], b: [+m[3], +m[4]] } : undefined;
}
/** What was chosen of a section, for an address and for a name: pāṭha|passages|piece. */
export const part = (k: string, a: number, b: number, cut?: Cut) => `${k}|${a}-${b}|${cut ? write(cut) : ''}`;
export function readPart(s: string | null) {
  const m = s?.match(/^([^|]*)\|(\d+)-(\d+)\|(.*)$/);
  return m ? { k: m[1], a: +m[2], b: +m[3], g: 0 as 0 | 1 | 2, cut: m[4] } : undefined;
}
