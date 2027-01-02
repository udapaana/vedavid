import { cells } from './script.js';

/** In a source's text, what is not the words: the letters of a gāna, a note's number, a typist's mark, a sign of a font we cannot read. */
export interface Piece { k: 'text' | 'letter' | 'note' | 'sign' | 'strong'; t: string }
const ODD = /(\+\+\+\(.*?\)\+\+\+|\[\^[^\]]*\]:?|\[\[.*?\]\]|<\/?[^<>\n]{1,60}>|\*\*|(?:\\?_){3,}|[\u0080-\u009f\ue000-\uf8ff]|\p{Cn})/u;

export function pieces(s: string): Piece[] {
  let strong = false;
  const out: Piece[] = [];
  for (const [i, x] of s.split(ODD).entries()) {
    if (x === '**') { strong = !strong; continue; }
    if (!x) continue;
    if (i % 2 === 0) out.push({ k: strong ? 'strong' : 'text', t: x.replace(/\\([!-/:-@[-`{-~])/g, '$1') });
    else if (x.startsWith('+++')) out.push({ k: 'letter', t: x.slice(3, -3) });
    else if (/^(?:[\u0080-\u009f\ue000-\uf8ff]|\p{Cn})$/u.test(x)) out.push({ k: 'sign', t: x });
    else out.push({ k: 'note', t: x.replace(/\\/g, '') });
  }
  return out;
}
export const code = (s: string) => `a sign of the source’s own font, not yet read (U+${s.codePointAt(0)!.toString(16).toUpperCase()})`;

export interface Cell { k: Piece['k']; t: string; d?: 1 }
/** A line in words, and each word in its syllables. In roman typing a word is one piece. */
export function words(line: string, whole = false): Cell[][] {
  const out: Cell[][] = [[]];
  for (const p of pieces(line.trim().replace(/\s+(?=[।॥|])/g, '\u00a0'))) {
    if (p.k !== 'text' && p.k !== 'strong') { out[out.length - 1].push({ k: p.k, t: p.t }); continue; }
    p.t.split(/[^\S\u00a0]+/).forEach((w, i) => {
      if (i) out.push([]);
      if (w) out[out.length - 1].push(...(whole || /[A-Za-z]/.test(w) ? [{ k: p.k, t: w }] : cells(w).map((c) => ({ k: p.k, ...c }))));
    });
  }
  return out.filter((w) => w.length);
}
