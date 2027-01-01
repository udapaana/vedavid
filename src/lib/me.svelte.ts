/** What this device remembers. Nothing of it is sent anywhere. */
import { browser } from '$app/environment';

export interface Unsent { work: string; passage: string; layer: string; word: number; was: string; reading: string; ground: string }
interface Me {
  z: 0 | 1 | 2;
  keep: Record<string, 1>; heart: Record<string, 1>; seen: Record<string, 1>; marks: Record<string, 1>;
  find: { work: string; by: string; at: string[] };
  texts: { shakha: string; group: string };
  last: string;
  unsent: Unsent[];
}
const KEY = 'vedavid';
const start: Me = { z: 0, keep: {}, heart: {}, seen: {}, marks: {}, find: { work: 'yajurveda/taittiriya/samhita', by: '', at: [] }, texts: { shakha: 'yajurveda/taittiriya', group: 'saṃhitā' }, last: '/yajurveda/taittiriya/samhita/1/1/1', unsent: [] };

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
/** A section is one thing however it is reached: its text, its way of dividing, its place. */
export const mark = (work: string, by: string, path: string[]) => `${work}${by ? '@' + by : ''}/${path.join('/')}`;
