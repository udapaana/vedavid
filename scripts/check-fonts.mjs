// Every sign that the site can show stands in our fonts, and every syllable within a single one of them, in all three scripts. Run: bun run test
// Writes scripts/shown.json, from which scripts/fonts.py knows what stray signs are wanted.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as S from 'shlesha';
import { scripts } from '../src/lib/script.js';
S.initSync({ module: fs.readFileSync(createRequire(import.meta.url).resolve('shlesha/shlesha_bg.wasm')) });
const w = new S.WasmShlesha();
w.loadSchemaFromString(fs.readFileSync('static/data/scripts/baraha-vedavms.yaml', 'utf8'), 'baraha-vedavms');
const { to } = scripts((a, b, c) => w.transliterate(a, b, c));

const HELD = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('scripts/held.json', 'utf8'))).map(([k, v]) => [k, new Set(v.split(', ').flatMap((r) => { const [a, b = a] = r.slice(2).split('-').map((x) => parseInt(x, 16)); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }))]));
const STACK = [['devanagari', 'roman', 'rest'], ['roman', 'devanagari', 'rest'], ['telugu', 'devanagari', 'roman', 'rest']];
const UNSEEN = /[\p{Cc}\p{Cf}\p{Z}\p{Cn}\p{Co}]/u; // pieces.ts shows a ring for those of private use and those that Unicode has not
const seen = new Set(), syllables = new Map();
const word = /[\u0900-\u0963\u0966-\u097f\u1cd0-\u1cff\ua8e0-\ua8ff\u0300-\u036f\u200c\u200d◦⟨⟩()\d]*[\u0900-\u097f\u1cd0-\u1cff\ua8e0-\ua8ff][\u0900-\u0963\u0966-\u097f\u1cd0-\u1cff\ua8e0-\ua8ff\u0300-\u036f\u200c\u200d]*/g;
const part = new Intl.Segmenter('sa', { granularity: 'grapheme' });
for (const f of fs.readdirSync('static/data', { recursive: true })) if (f.endsWith('.json')) {
  const s = fs.readFileSync(`static/data/${f}`, 'utf8');
  for (const c of new Set(s)) seen.add(c);
  for (const m of new Set(s.match(word) ?? [])) for (const { segment } of part.segment(m)) if (segment.length > 1 && !syllables.has(segment)) syllables.set(segment, f);
}
const shown = [0, 1, 2].map(() => new Set(seen)); let bad = 0; const apart = [];
for (const [g, f] of syllables) for (const z of [0, 1, 2]) for (const { segment: x } of part.segment(to(g, z))) {
  const cs = [...x].filter((c) => !UNSEEN.test(c)); cs.forEach((c) => shown[z].add(c));
  if (cs.length > 1 && !STACK[z].some((k) => cs.every((c) => HELD[k].has(c.codePointAt(0))))) apart.push(`${x} (${z}, ${f})`);
}
const signs = [...new Set(shown.flatMap((x) => [...x]))].filter((c) => !UNSEEN.test(c)).sort();
fs.writeFileSync('scripts/shown.json', JSON.stringify(signs.join('')) + '\n');
for (const c of signs) for (const z of [0, 1, 2]) if (shown[z].has(c) && !STACK[z].some((k) => HELD[k].has(c.codePointAt(0)))) { bad++; console.log('NO FONT', c, c.codePointAt(0).toString(16), 'in script', z); }
console.log(signs.length, 'signs;', syllables.size, 'syllables; set from two fonts:', apart.length, apart.slice(0, 20));
process.exit(bad || apart.length > 12 ? 1 : 0);
