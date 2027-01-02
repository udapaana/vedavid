// The change of script, tried on every text whose source types it in a way of its own, and on signs known beforehand. Run: bun run test
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as S from 'shlesha';
import { scripts, cells } from '../src/lib/script.js';
S.initSync({ module: fs.readFileSync(createRequire(import.meta.url).resolve('shlesha/shlesha_bg.wasm')) });
const w = new S.WasmShlesha();
w.loadSchemaFromString(fs.readFileSync('static/data/scripts/baraha-vedavms.yaml', 'utf8'), 'baraha-vedavms');
const { source, to } = scripts((a, b, c) => w.transliterate(a, b, c));
let bad = 0;
const is = (got, want) => { if (got !== want) { bad++; console.log('WRONG', JSON.stringify(got), 'for', JSON.stringify(want)); } };
is(source('iqShE tvOqrjE tvA$', 'baraha-vedavms'), 'इ॒षे त्वो॒र्जे त्वा᳚');
is(source('pratyu#ShTaq(gm)q rakShaqH', 'baraha-vedavms'), 'प्रत्यु॑ष्ट॒ꣳ॒ रक्षः॒');
is(to('इ॒षे', 1), 'i̱ṣe');
is(to('agnim īḷe', 0), 'अग्निम् ईळे');
is(to('न\ua8e2ः', 0), 'नः\ua8e2');
is(to('ख़ जय़या ड़', 1), 'ḵa jaẏayā ḍ\u0307a'.normalize('NFC'));
is(to('रा॒ꣳ॒स॑', 1), 'rā\u0331ꣳsa\u030d');
is(to('सꣴ', 1), 'saꣴ');
is(to('प्रउ॑ग क:', 1), 'praü\u030dga ka:');
is(to('तीर्ऋ', 1), 'tīrṛ');
is(to('विश्वम्\u030d', 1), 'viśvam\u030d');
is(to('भ्व१॑ः॒', 1), 'bhva1\u0331\u030dḥ');
is(to('ŕ̥tāya', 0), 'ऋ॑ताय');
is(to('1.24.q', 0), '१.२४.q');
is(to('ऱि॒ ऩ् मॉ', 1), 'r\u0324i\u0331 n\u0324 mô');
is(to('सॊमा॑', 1), 'sŏmā\u030d');
is(to('praüga', 0), 'प्रउग');
is(to('saṃhitā', 0), 'संहिता');
is(to('saṃhitā', 2), 'సంహితా');
is(to('अ॒ग्निम्', 0), 'अ॒ग्निम्');
is(cells('प्रत्यु॑ष्ट॒म्').map((c) => c.t).join('·'), 'प्र·त्यु॑·ष्ट॒म्');
if (process.argv[2]) { let n = 0; const P = JSON.parse(fs.readFileSync(process.argv[2])); for (const [a, b] of P) { const g = source(a, 'baraha-vedavms').replace(/\s+/g, ' ').trim(); const q = (x) => x.replace(/\|/g,'।').replace(/।।/g,'॥'); if (g !== q(b)) { if (n++ < 12) { const u=q(b); let i = 0; while (g[i] === u[i]) i++; console.log(JSON.stringify(g.slice(Math.max(0, i - 12), i + 25)), '|', JSON.stringify(u.slice(Math.max(0, i - 12), i + 25)),'|',a.length); } } } console.log(n, 'of', P.length, 'differ'); }
// nothing typed is left unread, and the syllables of a word are the whole word
const ix = JSON.parse(fs.readFileSync('static/data/index.json', 'utf8')), left = {};
let n = 0;
for (const v of ix.vedas) for (const s of v.shakhas) for (const k of s.works) {
  const c = JSON.parse(fs.readFileSync(`static/data/${k.id}/contents.json`, 'utf8'));
  for (let i = 0; i < c.starts.length; i++) for (const p of JSON.parse(fs.readFileSync(`static/data/${k.id}/p/${i}.json`, 'utf8'))) for (const l of Object.values(p.l)) {
    for (const v of Object.values(l.meta ?? {}).flat()) { const x = typeof v === 'object' ? v.value : v; if (typeof x === 'string') for (const m of source(x, c.editions[l.edition].script).match(/[A-Za-z~#$&^]+/g) ?? []) if (c.editions[l.edition].script === 'baraha-vedavms') left[m] = (left[m] ?? 0) + 1; }
    if (!l.text) continue;
    const from = c.editions[l.edition].script, t = source(l.text, from);
    n++;
    for (const x of t.split(/\s+/).slice(0, 40)) if (cells(x).map((q) => q.t).join('') !== x) { bad++; console.log('CELLS', x); }
    if (from === 'baraha-vedavms') for (const m of t.match(/[A-Za-z~#$&^]+/g) ?? []) left[m] = (left[m] ?? 0) + 1;
    if (from === 'devanagari' && n % 40 === 0) { const r = to(t, 1).match(/[\u0904-\u0939\u093e-\u094d]/g); if (r) { left['roman ' + r[0]] = (left['roman ' + r[0]] ?? 0) + 1; } const q = to(t, 2).match(/[\u0904-\u0939\u093e-\u094d]/g); if (q) left['telugu ' + q[0]] = (left['telugu ' + q[0]] ?? 0) + 1; }
  }
}
// and no letter is without its roman: every cluster of devanāgarī that stands in the data, in the text, the other copies or the commentaries. (ऄ and ऺ, which stand thrice in all, have none and stay as typed.)
const clusters = new Set();
for (const f of fs.readdirSync('static/data', { recursive: true })) if (/\/\d+\.json$/.test(f)) for (const m of fs.readFileSync(`static/data/${f}`, 'utf8').match(/[\u0900-\u0963\u0970-\u097f]+/g) ?? []) for (const c of m.match(/[\u0904-\u0939\u0958-\u0961\u0972-\u097f]\u093c?[\u093a-\u094f\u0951\u0952\u0955-\u0957\u0962\u0963]*/g) ?? []) clusters.add(c);
for (const c of clusters) { const r = to(c, 1); if (/\[[A-Z]|[\u0905-\u0939\u093c\u093e-\u094d]/.test(r)) { bad++; console.log('NO ROMAN', c, r); } }
console.log(clusters.size, 'clusters');
console.log(n, 'texts; left unread:', Object.entries(left).sort((a, b) => b[1] - a[1]).slice(0, 30));
process.exit(bad ? 1 : 0);
