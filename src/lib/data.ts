import type { Book, BookNode, Contents, Entry, Index, Node, Passage, Scheme, Section } from './types';

const held = new Map<string, Promise<unknown>>();
let version = '';

/** A file of the texts. The shell answers for an address that is no file, so what comes back must be seen to be data. */
function get<T>(path: string): Promise<T> {
  let p = held.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`/data/${path}${version ? `?v=${version}` : ''}`).then((r) => {
      if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) throw new Error(`not held: ${path}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => held.delete(path));
    if (held.size > 160) held.delete([...held.keys()].find((k) => k !== 'index.json')!);
    held.set(path, p);
  }
  return p;
}

export const index = () => get<Index>('index.json').then((i) => ((version = i.version), i));
export const contents = async (work: string) => (await index(), get<Contents>(`${work}/contents.json`));
export const book = async (work: string, k: string) => (await index(), get<Book>(`${work}/b/${k}/contents.json`));

/** The stretch in which a passage lies. */
export const stretch = (starts: number[], i: number) => starts.findLastIndex((a) => a <= i);

async function run<T>(starts: number[], from: number, count: number, read: (n: number) => Promise<T[]>) {
  const a = stretch(starts, from), b = stretch(starts, from + count - 1);
  const got = await Promise.all(Array.from({ length: b - a + 1 }, (_, k) => read(a + k)));
  return got.flat().slice(from - starts[a], from - starts[a] + count);
}

export async function passages(c: Contents, node: Node): Promise<{ at: number; p: Passage }[]> {
  const got = await Promise.all((node.r ?? []).map(async ([a, k]) => (await run(c.starts, a, k, (n) => get<Passage[]>(`${c.id}/p/${n}.json`))).map((p, j) => ({ at: a + j, p }))));
  return got.flat();
}

export const sheets = (b: Book, n: BookNode) => run(b.starts, n.i!, n.s ?? 1, (k) => get<[string, string][][]>(`${b.work}/b/${b.k}/${k}.json`));

/** What an edition (e) or a commentary (c) has for these passages, and for the divisions they stand in. */
export async function entries(c: Contents, kind: 'e' | 'c', key: string, at: number[]): Promise<Record<string, Entry[]>> {
  const has = (kind === 'e' ? c.editions[key].in : c.beside[key].in) ?? [];
  const want = [...new Set(at.map((i) => stretch(c.starts, i)))].filter((n) => has.includes(n));
  return Object.assign({}, ...(await Promise.all(want.map((n) => get<Record<string, Entry[]>>(`${c.id}/${kind}/${key}/${n}.json`)))));
}
/** The pieces that the source itself ties to no passage. */
export const rest = (c: Contents, kind: 'e' | 'c', key: string) => get<Entry[]>(`${c.id}/${kind}/${key}/rest.json`);

const lowest = new WeakMap<Scheme, Section[]>();
/** The lowest divisions of a way of dividing, in order. */
export function sections(s: Scheme, whole: number): Section[] {
  let out = lowest.get(s);
  if (!out) {
    const o: Section[] = [];
    const go = (nodes: Node[], path: string[]) => {
      for (const n of nodes) {
        const at = [...path, n.n];
        if (n.r) o.push({ path: at, node: n });
        if (n.parts) go(n.parts, at);
      }
    };
    go(s.tree, []);
    if (!s.tree.length) o.push({ path: [], node: { d: '', n: '', c: whole, r: [[0, whole]] } });
    lowest.set(s, (out = o));
  }
  return out;
}
export const scheme = (c: Contents, by: string | null) => c.schemes.find((s) => s.k === (by ?? '')) ?? c.schemes[0];
/** The divisions on the way to a section, from the top. */
export function way(s: Scheme, path: string[]): Node[] {
  const out: Node[] = [];
  let nodes: Node[] | undefined = s.tree;
  for (const n of path) { const x: Node | undefined = nodes?.find((q) => q.n === n); if (!x) break; out.push(x); nodes = x.parts; }
  return out;
}

export function pages(b: Book) {
  const o: { path: string[]; node: BookNode }[] = [];
  const go = (nodes: BookNode[], path: string[]) => { for (const n of nodes) { const at = [...path, n.k]; if (n.i !== undefined) o.push({ path: at, node: n }); if (n.parts) go(n.parts, at); } };
  go(b.tree, []);
  return o;
}

export const address = (page: 'learn' | 'read' | 'review', work: string, path: string[], by = '', more: Record<string, string | number> = {}) => {
  const q = new URLSearchParams({ ...(by ? { by } : {}), ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, String(v)])) }).toString();
  return `/${page}/${work}${path.map((p) => '/' + encodeURIComponent(p)).join('')}${q ? '?' + q : ''}`;
};
export const bookAddress = (work: string, k: string, path: string[] = []) => `/bhashya/${work}/${k}${path.map((p) => '/' + encodeURIComponent(p)).join('')}`;
