/** Copies of one text, set side by side word by word. Nothing is judged: each copy's words are given as they stand. */
import { deva, source } from './tongue.svelte';

const MARK = /[\u0951-\u0954\u1cd0-\u1ce8\u1ced\u1cf4\u1cf8\u1cf9\ua8e0-\ua8f1\ue000-\uf8ff]/g;
const ACCENTS = '\u0951\u0952\u1cd0-\u1ce8\ua8e0-\ua8f1';
const NASAL = ['ङक-घ', 'ञच-झ', 'णट-ढ', 'नत-ध', 'मप-भ'].map((v) => new RegExp(`${v[0]}([${ACCENTS}]*)्(?=[${v.slice(1)}])`, 'g'));
const VOWEL: Record<string, string> = { अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ए: 'े', ऐ: 'ै', ओ: 'ो', औ: 'ौ' };
/**
 * What is only a habit of writing counts as no difference: which sign is used for a nasal before its own class or at the end of a word, for a visarga,
 * for the long svarita; where the words are parted; stops and numbers. The letters and the accents remain.
 */
function bare(words: string[]) {
  let w = words.map((x) => x.replace(/\+\+\+.*?\+\+\+|\[\^.*?\]:?|\[\[.*?\]\]|<[^>]*>/g, '').replace(/[^\u0900-\u0963\u0970-\u097f\u1cd0-\u1cff\ua8e0-\ua8ff:]|[।॥]/g, '')).join('');
  w = w.replace(/्([अआइईउऊऋएऐओऔ])/g, (_, v) => VOWEL[v]).replace(/व्ँ/g, 'ं').replace(/[ँꣲꣳ\u1ce9-\u1cec\u1cee\u1cef\u1cf1]/g, 'ं').replace(/[\u1cf2\u1cf3\u1cf5\u1cf6ꣵ:]/g, 'ः').replace(/\u1cda/g, '\u0951');
  for (const r of NASAL) w = w.replace(r, 'ं$1');
  return w.replace(new RegExp(`म्([${ACCENTS}]*)$`), 'ं$1').replace(new RegExp(`([ंः])([${ACCENTS}]+)`, 'g'), '$2$1');
}
const letters = (w: string) => bare([w]).replace(MARK, '');

export const wordsOf = (text: string, script: string) => source(text, script).split(/\s+/).filter(Boolean);
const same = (a: string[], b: string[], accents: boolean) => { const x = bare(a.map(deva)), y = bare(b.map(deva)); return accents ? x === y : x.replace(MARK, '') === y.replace(MARK, ''); };

export interface Aligned { at: string[][]; differs: boolean[] }

/** For each word of the text, what a copy has in that place: a word, several that were divided otherwise, or nothing. */
export function align(text: string[], copy: string[], accents: boolean): Aligned | undefined {
  const a = text.map((w) => letters(deva(w))), b = copy.map((w) => letters(deva(w)));
  const n = a.length, m = b.length;
  if (n * m > 4_000_000) return undefined;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] && a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const at: string[][] = text.map(() => []), differs: boolean[] = text.map(() => false);
  let i = 0, j = 0, i0 = 0, j0 = 0;
  const gap = (i1: number, j1: number) => {
    const ours = text.slice(i0, i1), theirs = copy.slice(j0, j1);
    if (!ours.length && theirs.length && theirs.some((w) => letters(deva(w))) && i0 > 0) { at[i0 - 1] = [...at[i0 - 1], ...theirs]; differs[i0 - 1] = true; return; }
    const differ = !same(ours, theirs, accents);
    for (let k = i0; k < i1; k++) { at[k] = theirs; differs[k] = differ; }
  };
  while (i < n && j < m) {
    if (a[i] && a[i] === b[j]) {
      gap(i, j);
      at[i] = [copy[j]]; differs[i] = accents && !same([text[i]], [copy[j]], true);
      i0 = ++i; j0 = ++j;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  gap(n, m);
  return { at, differs };
}
