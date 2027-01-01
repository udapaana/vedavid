/** What this device remembers. Nothing of it is sent anywhere. */
import { browser } from '$app/environment';

export interface Unsent { work: string; passage: string; layer: string; word: number; was: string; reading: string; ground: string }
/** How a section was left: its pāṭha, the passages shown, how much of them, and the piece, if one was chosen. */
export interface Left { k: string; a: number; b: number; g: 0 | 1 | 2; cut?: string }
/** How often a thing was recited: on the last day, and in all. */
export interface Said { day: string; n: number; all: number }
interface Me {
  z: 0 | 1 | 2;
  keep: Record<string, 1>; heart: Record<string, 1>; seen: Record<string, 1>; marks: Record<string, 1>;
  left: Record<string, Left>; said: Record<string, Said>;
  find: { work: string; by: string; at: string[] };
  texts: { shakha: string; group: string };
  last: string;
  unsent: Unsent[];
}
const KEY = 'vedavid';
const start: Me = { z: 0, keep: {}, heart: {}, seen: {}, marks: {}, left: {}, said: {}, find: { work: 'yajurveda/taittiriya/samhita', by: '', at: [] }, texts: { shakha: 'yajurveda/taittiriya', group: 'saṃhitā' }, last: '/yajurveda/taittiriya/samhita/1/1/1', unsent: [] };

function read(): Me {
  try { return { ...start, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return start; }
}
export const me: Me = $state(browser ? read() : start);

if (browser) {
  $effect.root(() => {
    $effect(() => {
      const now = JSON.stringify(me);
      try { localStorage.setItem(KEY, now); } catch { /* a device that keeps nothing */ }
    });
  });
}
export function flip(set: Record<string, 1>, k: string) { if (set[k]) delete set[k]; else set[k] = 1; }
/** Recited once more, today. */
export function recited(k: string) {
  const x = me.said[k], day = today();
  me.said[k] = { day, n: x?.day === day ? x.n + 1 : 1, all: (x?.all ?? 0) + 1 };
}
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The day on which a section, or any piece of it, was last recited. */
export const last = (k: string) => Object.entries(me.said).reduce((m, [q, x]) => ((q === k || q.startsWith(k + '|')) && x.day > m ? x.day : m), '');
/** A section is one thing however it is reached: its text, its way of dividing, its place. */
export const mark = (work: string, by: string, path: string[]) => `${work}${by ? '@' + by : ''}/${path.join('/')}`;
