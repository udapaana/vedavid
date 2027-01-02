/**
 * The scripts. Shlesha turns the text; what stands here is what it does not do:
 * the signs that VedaVMS keeps apart, the accents in roman, the sāman signs, and the place of a stroke beside a visarga.
 * Plain JavaScript, so that scripts/check-script.mjs can run it as it is.
 */
/** @typedef {0 | 1 | 2} Z  devanāgarī, roman, telugu */

const ACCENT = '\u0951\u0952\u1cda';
export const MARKS = 'ऀँंः\u0951-\u0954\u0323-\u0331\u030d\u1cd0-\u1ce8\u1ced\u1cf2-\u1cf9\ua8e0-\ua8f1\ue903';
const DEVA = /[\u0900-\u097f\u1cd0-\u1cff\ua8e0-\ua8ff]/;

/** @type {Record<string, string>} the numerals and letters that stand over a sāman, for the scripts that have no such signs */
const SUP = { '\ua8ea': 'ᵃ', '\ua8eb': 'ᵘ', '\ua8ec': 'ᵏ', '\ua8ed': 'ⁿ', '\ua8ee': 'ᵖ', '\ua8ef': 'ʳ', '\ua8f0': 'ᵛⁱ', '\ua8f1': '’' };
[...'⁰¹²³⁴⁵⁶⁷⁸⁹'].forEach((c, i) => (SUP[String.fromCharCode(0xa8e0 + i)] = c));
const sam = (/** @type {string} */ x) => x.replace(/[\ua8e0-\ua8f1]/g, (c) => SUP[c] ?? c);

/** Roman as it is printed: a stroke above for the svarita, a stroke below for the anudātta. @param {string} s */
function roman(s) {
  let x = s.normalize('NFD').replace(/([aeiourl\d\u0304\u0306\u0308\u0325\u0323\u0331]+)\u0301/g, '$1\u030d').replace(/\u030d\u0300/g, '\u030e');
  // the accent typed after ꣳ or ꣴ belongs to the vowel before it
  x = x.replace(/([ꣳꣴ])([\u0331\u030d\u030e\u0301]+)/g, (_, c, a) => c + a.replace('\u0301', '\u030d'));
  x = x.replace(/([aeiourl][\u0300-\u036f]*)([ꣳꣴ])([\u0331\u030d\u030e]+)/g, (_, v, c, a) => v + [...a].filter((c) => !v.includes(c)).join('') + c);
  // and so a stroke typed after a visarga or ँ
  x = x.replace(/([aeiourl\d][\u0300-\u036f]*)(h\u0323|m\u0310)([\u0331\u030d\u030e]+)/g, (_, v, c, a) => v + [...a].filter((c) => !v.includes(c)).join('') + c);
  return x.normalize('NFC').replace(/।/g, '|').replace(/॥/g, '||').replace(/'/g, '’');
}

/** Letters for which shlesha has no roman, and prints a code: the short e and o. Each has a breve, so that neither is taken for the plain letter. @type {Record<string, string>} */
const WANTING = { VowelE: 'e\u0306', VowelO: 'o\u0306' };
/** Letters that shlesha leaves in devanāgarī, as if they were no letters. A sign of private use stands for each on the way; the vowel after it is written as a vowel alone. @type {Record<string, string>} */
const ALONE = { ऩ: '\ue7f0', ऱ: '\ue7f1', ऴ: '\ue7f2', 'ॅ': '\ue7f3', ऍ: '\ue7f3', 'ॉ': '\ue7f4', ऑ: '\ue7f4' };
const ROMAN = ['n\u0324', 'r\u0324', 'l\u0324', 'e\u0302', 'o\u0302'];
/** @type {Record<string, string>} */
const VOWEL = { '': 'अ', 'ा': 'आ', 'ि': 'इ', 'ी': 'ई', 'ु': 'उ', 'ू': 'ऊ', 'ृ': 'ऋ', 'े': 'ए', 'ै': 'ऐ', 'ो': 'ओ', 'ौ': 'औ', '्': '' };
const alone = (/** @type {string} */ s) => s.replace(/([ऩऱऴ])([ािीुूृेैोौ्]?)(?![ॅॉ])/g, (_, c, v) => ALONE[c] + VOWEL[v]).replace(/([क-ह]\u093c?)?([ॅॉ])/g, (_, c, v) => (c ? c + '्' : '') + ALONE[v]).replace(/[ऍऑ]/g, (c) => ALONE[c]);
const letters = (/** @type {string} */ x) => x.replace(/\[((?:Consonant|Vowel)[A-Z]\w*)\]/g, (m, k) => WANTING[k] ?? m).replace(/[\ue7f0-\ue7f4]/g, (c) => ROMAN[c.charCodeAt(0) - 0xe7f0]);

/**
 * What shlesha would write in its own way, in roman: ꣳ and ꣴ as (gm) and (gg), and a colon between letters that would else run together.
 * Here the two signs stand as they are, and i or u apart from an a before it has two dots, praüga.
 * ड़, for which shlesha writes what we have for ऱ, has a dot above. A colon of the text itself is kept.
 */
const held = (/** @type {string} */ x) => x.replace(/ꣳ/g, '\ue7f5').replace(/ꣴ/g, '\ue7f6').replace(/:/g, '\ue7f7');
const given = (/** @type {string} */ x) => x.normalize('NFD').replace(/r\u0324/g, 'ḍ\u0307').replace(/(a[\u0300-\u036f]*(?:[\u1cd0-\u1ce8\ua8e0-\ua8f1]*)):([iu])(?!\u0304)/g, '$1$2\u0308').replace(/:/g, '')
  .replace(/\ue7f5/g, 'ꣳ').replace(/\ue7f6/g, 'ꣴ').replace(/\ue7f7/g, ':');

/** Devanāgarī as the font needs it: a stroke that follows a visarga stands under the syllable. @param {string} s */
const deva = (s) => s.replace(new RegExp(`ः([${ACCENT}\ua8e0-\ua8f1]+)`, 'g'), '$1\ue903').replace(new RegExp(` (?=[${ACCENT}])`, 'g'), '\u00a0');

/** Two signs that a browser takes for devanāgarī alone: in another script it would part them from their letter. Our fonts draw them at these places too. */
const borne = (/** @type {string} */ x) => x.replace(/ऀ/g, '\u0352').replace(/ॗ/g, '\u032b');
/** Letters of devanāgarī that shlesha does not turn into telugu. @type {Record<string, string>} */
const TELUGU = { ऱ: 'ఱ', ऩ: 'న\u0c3c', ऴ: 'ఴ' };
/** A vowel sign typed after a vowel: kept apart, or the browser puts a dotted circle between them. */
const apart = (/** @type {string} */ x) => x.replace(/([अ-औॠॡॲ-ॷఅ-ఔ])(?=[\u093a\u093b\u093e-\u094c\u094e\u094f\u0955-\u0957\u0962\u0963\u032b\u0c3e-\u0c4c])/g, '$1\u200c');

/** @param {(text: string, from: string, to: string) => string} shlesha */
export function scripts(shlesha) {
  /** The typists' English stands among the Sanskrit in the same letters. A line of it is known by words that no Sanskrit has. @param {string} s */
  const english = (s) => !/[q#$]/.test(s) && /(^|[^A-Za-z])(of|with|starting|series|padams?|ver|notes?|document|last|for|Korvai|Ghanam)(?![A-Za-z])/i.test(s);
  /** What VedaVMS types, in devanāgarī. Its references, (A1) or (TB-1.2), are left as they are. @param {string} s @returns {string} */
  function baraha(s) {
    if (s.includes('\n')) return s.split('\n').map(baraha).join('\n');
    if (english(s)) return s;
    /** @type {string[]} */ const kept = [];
    let x = s.replace(/\((?:[AP]\d+|[A-Z]{2}[-\d. ,]+)\)/g, (m) => (kept.push(m), '\ue7ff'));
    x = x.replace(/~M(?=\S)/g, '\ue7fe').replace(/~M/g, '').replace(/qq+/g, 'q').replace(/\(gg\)([q#$]+)/g, '(gg$1)').replace(/\(gg/g, '(\ue7fc').replace(/\(gm\)/g, '\ue7fd');
    x = shlesha(x.replace(/\|\|/g, '॥').replace(/\|/g, '।'), 'baraha-vedavms', 'devanagari');
    x = x.replace(/\ue7fd/g, 'ꣳ').replace(/\ue7fe/g, 'ꣲ').replace(/\ue7fc/g, 'ग्ग्').replace(new RegExp(`([${ACCENT}]+)([ंःँ])`, 'g'), '$2$1');
    return x.replace(/\ue7ff/g, () => kept.shift() ?? '');
  }
  /** What is typed in a source, as its own tradition writes it. @param {string} s @param {string} from */
  const source = (s, from) => (from === 'baraha-vedavms' ? baraha(s) : s);

  /** @param {string} s @param {Z} z */
  function one(s, z) {
    if (!s) return s;
    if (DEVA.test(s)) {
      s = s.replace(/ౢ/g, 'ॢ'); // one printed text has the telugu sign for this vowel
      const u = s.replace(/ᳪ/g, 'ꣳ');
      if (z === 0) return tail(apart(deva(s)));
      if (z === 2) return tail(apart(borne(sam(shlesha(u.replace(/[ऱऩऴ]/g, (c) => TELUGU[c]), 'devanagari', 'telugu')))));
      return borne(sam(roman(letters(given(shlesha(held(alone(u)).replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)), 'devanagari', 'iast')))).replace(/ꣲ/g, 'm̐')));
    }
    if (/[A-Z]/.test(s) || english(s)) return s;
    if (z === 1) return s;
    // ḷ before a vowel is the consonant; r̥ and ṁ are other ways of writing ṛ and ṃ; ï and ü stand apart from the a before them
    const u = s.normalize('NFC').replace(/r̥/g, 'ṛ').replace(/l̥/g, 'ḷ').replace(/ṁ/g, 'ṃ').replace(/ḷ(?=h?[aāáàiīíìuūúùeéèoóò])/g, 'ḻ');
    return u.split(/([ïüfqwxz])/).map((p) => (/[fqwxz]/.test(p) ? p : p ? shlesha(p === 'ï' ? 'i' : p === 'ü' ? 'u' : p, 'iast', z === 2 ? 'telugu' : 'devanagari') : '')).join('');
  }
  /** @type {Map<string, string>[]} */ const known = [new Map(), new Map(), new Map()];
  /** @param {string} s @param {Z} z */
  function to(s, z) {
    let x = known[z].get(s);
    if (x === undefined) {
      if (known[z].size > 60000) known[z].clear();
      // English set among the Sanskrit is left as it is
      x = DEVA.test(s) && /[A-Za-z]/.test(s) ? s.split(/([A-Za-z\u00c0-\u024f][^\u0900-\u097f]*)/).map((p, i) => (i % 2 ? p : one(p, z))).join('') : one(s, z);
      known[z].set(s, x);
    }
    return x;
  }
  return { source, to };
}

const C = '\\u0915-\\u0939\\u0958-\\u095f\\u0978-\\u097f', V = '\\u0904-\\u0914\\u0960\\u0961\\u0972-\\u0977';
const CELL = new RegExp(`(?:[${C}]\u093c?(?:\u094d[${C}]\u093c?)*\u094d?|[${V}])[\u093e-\u094c\u094e\u094f\u0955-\u0957\u0962\u0963\u093a\u093b]?[${MARKS}]*\u093d?|[^]`, 'gu');
const DIVIDES = /^[\u00a0\u0964\u0965|]$/, HEAD = new RegExp(`^[${C}${V}]`), CLOSED = new RegExp(`\u094d[${MARKS}]*$`);

/** A tone typed before a visarga or an anusvāra is set after it: in that order alone does the font join them. Both remain. @param {string} s */
const tail = (s) => s.replace(/([\u0951\u0952\u1cd0-\u1ce8\ua8e0-\ua8f1¹²³⁰-⁹ʰ-˿ᴬ-ᵪ]+)([ंःంః])/g, '$2$1');
/** The syllables of a word, each with what hangs on it. @param {string} word @returns {{t: string, d?: 1}[]} */
export function cells(word) {
  /** @type {{t: string, d?: 1}[]} */ const out = [];
  for (const m of word.match(CELL) ?? []) {
    const l = out[out.length - 1];
    if (DIVIDES.test(m)) {
      if (l?.d) l.t += m;
      else out.push({ t: m, d: 1 });
    } else if (l && !l.d && (CLOSED.test(m) || !HEAD.test(m))) l.t += m;
    else out.push({ t: m });
  }
  return out;
}
