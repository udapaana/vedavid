/** A section, fetched by its address: /<page>/<veda>/<śākhā>/<work>/<its divisions>?by=<way of dividing> */
import { contents, passages, scheme, sections, way } from './data';
import type { Contents, Node, Passage, Scheme, Section } from './types';

export interface Here { c: Contents; s: Scheme; by: string; path: string[]; node: Node; way: Node[]; ps: { at: number; p: Passage }[]; before?: Section; after?: Section }

export async function here(address: string, by: string | null): Promise<Here> {
  const parts = address.split('/').filter(Boolean).map(decodeURIComponent);
  const c = await contents(parts.slice(0, 3).join('/')), s = scheme(c, by), all = sections(s, c.n), want = parts.slice(3);
  // an address that stops short leads to the first section under it
  const i = Math.max(0, all.findIndex((x) => want.every((n, k) => x.path[k] === n) && x.path.length === want.length), want.length && !all.some((x) => x.path.join('/') === want.join('/')) ? all.findIndex((x) => want.every((n, k) => x.path[k] === n)) : 0);
  const { path, node } = all[i];
  return { c, s, by: s.k, path, node, way: way(s, path), ps: await passages(c, node), before: all[i - 1], after: all[i + 1] };
}
/** The number of a section as it is cited: 1.1.2, or the names where the divisions have names. */
export const cited = (w: Node[]) => w.filter((n) => n.d).map((n) => n.name ?? n.n);
