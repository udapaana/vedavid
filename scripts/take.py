#!/usr/bin/env python3
"""Takes the texts for the site from a clone of udapaana/data, and writes static/data/.

    python3 scripts/take.py /path/to/data

Every text stands by itself, in the divisions its śākhā gives it. Nothing is mended, and nothing is tied that the source does not tie:

- a commentary stands beside a passage only where its own page sets it there (TIED);
- the others were cut, in that repository, by a search for quoted words. Those cuts are not used. Each such book is read again from its own pages, whole;
- the books for recitation ("views") are left out.

What is written:

    index.json                          vedas, śākhās, texts, commentaries
    <work>/contents.json                divisions, layers, editions; passages are known by their place in the work, counted from 0
    <work>/p/<n>.json                   the passages, in stretches; "starts" in contents.json says where each begins
    <work>/e/<edition>/<n>.json         another edition, over the same stretch, by passage or by division
    <work>/c/<name>/<n>.json            a commentary that its source sets beside the passages
    <work>/b/<name>/contents.json, …    a commentary that is a book by itself, by its own pages
"""
import collections
import hashlib
import json
import re
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import yaml

DATA = Path(sys.argv[1]).resolve()
SRC = DATA / 'build/reader'
OUT = Path(__file__).resolve().parent.parent / 'static/data'
SHEET = 24_000          # letters on a sheet of a commentary, more or less
SIZE = 150_000          # bytes in a stretch, more or less

sys.argv = sys.argv[:1]
sys.path[:0] = [str(DATA / 'tools/companions'), str(DATA / 'tools/collate'), str(DATA / 'tools/structure'), str(DATA / 'tools/reader')]
import make as reader  # noqa: E402
import marks  # noqa: E402
import readers  # noqa: E402
import vishvasa  # noqa: E402

BESIDE = 'The blocks of this name that stand beside the passages on his page'
TIED = {'samaveda/jaiminiya/kena-upanishad/madhva', 'yajurveda/taittiriya/apastamba-shrauta-sutra/kapardisvamin-haradatta'}     # each note says that the book sets it so
# Books whose own pages are the divisions of the text, one page to a division, named by its numbers.
PAGED = {'yajurveda/taittiriya/samhita/sayana'}

read = lambda p: json.loads(p.read_text(encoding='utf8'))
pack = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def write(path, o):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(pack(o) + '\n', encoding='utf8')


# ---------------------------------------------------------------- names

GROUPS = ['saṃhitā', 'gāna', 'brāhmaṇa', 'āraṇyaka, upaniṣad', 'kalpa', 'prātiśākhya, śikṣā']


def group(name):
    for pattern, g in [('Gāna', 'gāna'), ('^(Aśvamedha|Khilāni|Ekāgni|Saṃhitā$)', 'saṃhitā'), ('Śikṣā|Prātiśākhya', 'prātiśākhya, śikṣā'),
                       ('Kalpa|kalpa|Śrautasūtra|Gṛhya|Dharmasūtra|Śulbasūtra|medh|Medh|Pariśeṣa|Gotrapravara|Trikāṇḍa|Upagrantha|Pratihāra|Kṣudra', 'kalpa'),
                       ('Brāhmaṇa|Anvākhyāna|Prapāṭhakas', 'brāhmaṇa'), ('Āraṇyaka|Upaniṣad', 'āraṇyaka, upaniṣad')]:
        if re.search(pattern, name):
            return g
    return 'prātiśākhya, śikṣā'


def named(n):
    """(the Sanskrit name, what is said of it in English)"""
    n = n.replace('Prapāṭhakas', 'Prapāṭhaka').replace('Ūha and Rahasya', 'Ūha, Rahasya')
    m = re.match(r'^(.*?), (of |another|fragments|the |as )(.*)$', n)
    if not m:
        return n.lower(), ''
    return (f'{m[1]}, {m[3]}'.lower(), '') if m[2] == 'of ' else (m[1].lower(), m[2] + m[3].replace('ṭīkā', 'commentary'))


def titled(t, work):
    """The same for the title of a commentary."""
    said = ''
    for z in (', a second copy', ', in part'):
        if t.endswith(z):
            t, said = t[:-len(z)], z[2:]
    m = re.match(r'The (\S+) of (.*)$', t) or re.match(r'(.*), of (.*)$', t)
    q = re.match(r"(?:The )?([^ ]+(?: [^ ]+)?) on (?:the )?([^,]+?)(?:, (.*))?$", t)
    if q and not re.search("['’]|ommentary", t):
        return f'{q[2]}, {q[1]}'.lower(), q[3] or said
    if not m and ' ' not in t:
        return t.lower(), said
    if not m or re.search(r'\b(on|the|with|ascribed)\b', t[4:]):
        return work, f'{t}, {said}' if said else t
    a, _, more = m[2].partition(', ')
    return f'{a}, {m[1]}'.lower(), ', '.join(x for x in (more, said) if x)


DIVISION = {'verse': 'ṛc', 'song': 'sāman', 'part of the ārcika': ''}
division = lambda d: DIVISION.get(d.lower(), d.lower())


# ---------------------------------------------------------------- a work

def opening(p, c):
    """The first words, for the lists. Signs of typing are left out of these, and only of these."""
    for l in p['layers'].values():
        t = l.get('text')
        if not t:
            continue
        typed = c['editions'][l['edition']]['script'] == 'baraha-vedavms'
        t = re.sub(r'<[^<>]*>|\[\^[^\]]*\]:?|\[\[.*?\]\]|\*\*|\\', ' ', t)
        t = re.sub(r'\+\+\+(\(.*?\))\+\+\+', r'\1', t)
        t = re.sub(r'[।॥|/\d०-९\[\]{}]+|\s-\s|[_—]{2,}', ' ', t)
        out = ''
        for w in t.split():
            if out and len(out) + len(w) > (52 if typed else 40):
                break
            out = f'{out} {w}'.strip()
        if out:
            return [out, l['edition']]
    return ['', '']


# ---------------------------------------------------------------- what the source prints within the text

INSIDE = {'repeat', 'note', 'unknown', 'fifty', 'appendix_number', 'code', 'number', 'sentences', 'in_paryaya'}


def marked_lines(wid, k):
    """{record: (its line, its marks)} of an edition whose text and metadata have been parted; else None."""
    path = DATA / 'marks' / wid / f'{k}.jsonl'
    if not path.exists():
        return None
    with open(path, encoding='utf8') as f:
        found = {x['id']: x['marks'] for x in map(json.loads, f)}
    with open(DATA / 'corpus' / wid / f'{k}.jsonl', encoding='utf8') as f:
        return {x['id']: (x['text'], found.get(x['id'], [])) for x in map(json.loads, f)}


def in_place(raw, found, regular):
    """A line without its marks, and the same with those left where they stand that fall between words of the text: a phrase sung twice, a variant, a count.
    The reader's copy names these, but does not say where they stood."""
    text = [bool(c.strip()) for c in raw]
    for a, b, *_ in found:
        text[a:b] = [False] * (b - a)
    if True not in text:
        return '', '', []
    first, last = text.index(True), len(text) - 1 - text[::-1].index(True)
    said = [m for m in found if m[2] not in marks.WRAP]
    stay = [m for m in said if m[2] in INSIDE and first < m[0] and m[1] <= last]
    holds = [m for m in found if m[2] in marks.WRAP]
    def about(m):           # what holds a mark: brackets on both its sides, or round it
        before, after = [x for x in holds if x[1] == m[0]], [x for x in holds if x[0] == m[1]]
        return [x for x in holds if x[0] <= m[0] and m[1] <= x[1]] + (before + after if before and after else [])
    kept = [x for m in stay for x in [m, *about(m)]]
    left = [m for m in found if m not in kept]
    plain = lambda ms: regular(marks.text_only(raw, ms))
    return plain(found), plain(left), stay


def put_back(row, records, lines, regular):
    """The text of a row of the reader's copy, with what stands within it in its place, and no longer in `meta`. Says whether there was any it could not place."""
    got = [in_place(*lines[r], regular) for r in records]
    stay = [m for g in got for m in g[2]]
    if not stay:
        return 0
    if '\n'.join(g[0] for g in got if g[0]) != row['text']:
        return 1
    row['text'] = '\n'.join(g[1] for g in got if g[1])
    meta = dict(row['meta'])
    for m in stay:
        v = meta[m[2]]
        value = reader.known(m[3], regular) if m[2] not in marks.SIGN else True
        v = list(v) if isinstance(v, list) else [v]
        v.remove({'value': value, **m[4]} if len(m) > 4 else value)
        meta[m[2]] = v
    row['meta'] = {k: v if len(v) > 1 else v[0] for k, v in ((k, v if isinstance(v, list) else [v]) for k, v in meta.items()) if v}
    return 0


def once(row):
    """`beside` says over again, in its old form, what `meta` says. Dropped, where it is so."""
    flat = lambda v: [str(x) for x in (v if isinstance(v, list) else [v])]
    b, m = row.get('beside'), row.get('meta', {})
    if isinstance(b, dict) and all(k in m and flat(m[k]) == flat(v) for k, v in b.items()):
        del row['beside']


def lowest(nodes):
    for x in nodes:
        if 'r' in x:
            yield x
        yield from lowest(x.get('parts', []))


def stretches(passages):
    starts, size = [0], 0
    for i, p in enumerate(passages):
        z = len(pack(p).encode())
        if size and size + z > SIZE:
            starts.append(i)
            size = 0
        size += z
    return starts


def sheets(units):
    """A long page, in sheets that a telephone can show: cut between paragraphs, and nothing else done to it."""
    out, size = [[]], 0
    for label, text in units:
        parts = [(k == 0, q) for p in re.split(r'(?<=\n)\s*\n', text) for k, q in enumerate(re.findall(r'(?s).{%d,}?[।॥](?=\s)|.+$' % SHEET, p) if len(p) > 2 * SHEET else [p])]
        for n, (opens, part) in enumerate(parts):
            if size and size + len(part) > SHEET:
                out.append([])
                size = 0
            if out[-1] and n and out[-1][-1][0] == label and size:
                out[-1][-1][1] += ('\n\n' if opens else '') + part
            else:
                out[-1].append([label, part])
            size += len(part)
    return out


def page_book(spec, folder):
    """A commentary by its own pages: (tree, pages). The folders are its divisions, and the titles are those its pages bear."""
    pages, tree = [], []

    def title(path):
        if not path.is_file():
            return ''
        m = re.search(r'^title\s*=\s*"(.*?)"\s*$', path.read_text(encoding='utf8')[:2000], re.M)
        return m[1].strip() if m else ''
    for name in spec['files']:
        root = readers.Path(DATA / vishvasa.ROOTS[spec['root']] / name)
        for p, _ in readers._files(root, spec.get('group')):
            rel = str(p.relative_to(root)) if p != root else p.name
            if not p.is_file() or spec.get('skip') and re.search(spec['skip'], rel):
                continue
            units = [[a, b] for a, b, _ in vishvasa.pieces({'files': []}, [p])]
            if not units:
                continue
            at, here, nodes = [], root, tree
            for part in (p.relative_to(root).parent.parts if p != root else ()):
                here = here / part
                at.append(part)
                node = next((n for n in nodes if n.get('k') == part and 'parts' in n), None)
                if not node:
                    node = {'k': part, 't': title(here / '_index.md') or part, 'parts': []}
                    nodes.append(node)
                nodes = node['parts']
            cut = sheets(units)
            nodes.append({'k': p.stem, 't': title(p) or p.stem, 'i': len(pages), **({'s': len(cut)} if len(cut) > 1 else {})})
            pages += cut
    return tree, pages


def work(args):
    w, made = args
    wid, c = w['id'], read(SRC / w['id'] / 'contents.json')
    out = OUT / wid
    passages, base = [], {}
    for f in c['files']:
        base[f] = len(passages)
        passages += read(SRC / wid / f)
    place = {p['id']: i for i, p in enumerate(passages)}
    dplace = {}

    def tree(nodes):
        t = []
        for x in nodes:
            n = {'d': x['division'], 'n': x['n']}
            if x.get('name'):
                n['name'] = x['name'].lower()
            if x.get('id'):
                n['id'] = x['id']
                dplace.setdefault(x['id'], place[x['first']])
            n['c'] = x['passages']
            if 'at' in x:
                n['r'] = [[base[a['file']] + a['from'], a['count']] for a in x['at']]
                n['o'] = opening(passages[n['r'][0][0]], c)
            if 'parts' in x:
                n['parts'] = tree(x['parts'])
            t.append(n)
        return t
    main = tree(c['contents'])
    held = {j for x in lowest(main) for i, k in x['r'] for j in range(i, i + k)}
    loose = [i for i in range(len(passages)) if i not in held]
    if main and loose:          # passages that stand in no division
        main.append({'d': '', 'n': '0', 'c': len(loose), 'r': [[i, 1] for i in loose], 'o': opening(passages[loose[0]], c)})
        print(wid, 'has', len(loose), 'passages in no division')
    schemes = [{'k': '', 'divisions': {k: division(v) for k, v in c['divisions'].items()}, 'tree': main}]
    for k, a in c['arrangements'].items():
        schemes.append({'k': k, 'divisions': {x: division(y) for x, y in a['divisions'].items()}, 'tree': tree(a['contents'])})
    parted = {k: marked_lines(wid, k) for k, e in c['editions'].items() if e.get('marked')}
    regular = {k: reader.signs.regular(f'{wid}/{k}', {'baraha-vedavms': 'baraha', 'iast': 'roman'}.get(c['editions'][k]['script'], '')) for k in parted}
    astray = collections.Counter()
    for p in passages:
        for l in p['layers'].values():
            if l.get('meta') and parted.get(l['edition']):
                astray[l['edition']] += put_back(l, l['records'], parted[l['edition']], regular[l['edition']])
            once(l)
    slim = [{'id': p['id'], 'n': p['in'][-1], 'l': p['layers'], **({'recensions': p['recensions']} if 'recensions' in p else {})} for p in passages]
    starts = stretches(slim)
    ends = starts[1:] + [len(slim)]
    for n, (a, b) in enumerate(zip(starts, ends)):
        write(out / f'p/{n}.json', slim[a:b])

    def stretch(i):
        return max(n for n, a in enumerate(starts) if a <= i)

    def spread(kind, key, entry, folder):
        """The entries of an edition or a commentary, by the stretch in which their passage lies."""
        got = collections.defaultdict(dict)
        for f in entry['files']:
            for pid, rows in read(SRC / wid / kind / key / f['file']).items():
                i = place.get(pid, dplace.get(pid))
                i = base[f['beside']] + f['from'] if i is None else i
                for r in rows:
                    if kind == 'editions' and r.get('meta') and parted.get(key) and r.get('record'):
                        astray[key] += put_back(r, [r['record']], parted[key], regular[key])
                    once(r)
                got[stretch(i)].setdefault(pid, []).extend(rows)
        for n, o in got.items():
            write(out / folder / key / f'{n}.json', o)
        return sorted(got)
    editions = {}
    for k, e in c['editions'].items():
        chosen = e['chosen'] if isinstance(e['chosen'], int) else sum(e['chosen'].values())
        o = {x: e[x] for x in ('title', 'url', 'layer', 'layer_name', 'script', 'accents', 'note') if e.get(x)}
        o['chosen'], o['passages'] = chosen, e['passages']
        if chosen != e['passages'] or e['unplaced'] or e['layer'] not in c['layers']:       # else its text is the text itself
            o['in'] = spread('editions', k, e, 'e')
            if e['unplaced']:
                rest = [x for f in (e.get('unplaced_files') or ['unplaced.json']) for x in read(SRC / wid / 'editions' / k / f)]
                write(out / 'e' / k / 'rest.json', rest)
                o['rest'] = len(rest)
        editions[k] = o
    if sum(astray.values()):
        print(wid, 'has lines whose signs within the text could not be put back:', {k: v for k, v in astray.items() if v})
    beside, books = {}, []
    sname, said = named(w['name'])
    for k, e in c['companions'].items():
        cid = f'{wid}/{k}'
        if e['kind'] == 'image':
            beside[k] = {'kind': 'image', 'title': e['title'], 'in': spread('companions', k, e, 'c')}
            continue
        name, en = titled(e['title'], sname)
        row = {'k': k, 'work': wid, 'name': name, 'en': en}
        if (e.get('note') or '').startswith(BESIDE) or cid in TIED:
            beside[k] = {'kind': e['kind'], 'name': name, 'en': en, 'in': spread('companions', k, e, 'c')}
            if e['unplaced']:
                write(out / 'c' / k / 'rest.json', [x for f in e['unplaced_files'] for x in read(SRC / wid / 'companions' / k / f)])
                beside[k]['rest'] = e['unplaced']
                print(cid, 'has', e['unplaced'], 'pieces that its book sets beside no passage')
            books.append({**row, 'beside': 1, 'n': len(passages)})
            continue
        t, pages = page_book(made[cid], out)
        assert pages, cid
        first = stretches(pages)
        for n, (a, b) in enumerate(zip(first, first[1:] + [len(pages)])):
            write(out / 'b' / k / f'{n}.json', pages[a:b])
        write(out / 'b' / k / 'contents.json', {**row, 'of': sname, 'starts': first, 'tree': t, 'n': len(pages), **({'paged': 1} if cid in PAGED else {})})
        books.append({**row, 'n': len(pages), **({'paged': 1} if cid in PAGED else {})})
    write(out / 'contents.json', {
        'id': wid, 'name': sname, 'en': said, 'cite': w['cite'], 'n': len(passages), 'layers': c['layers'], 'recensions': c['recensions'],
        'starts': starts, 'schemes': schemes, 'editions': editions, **({'said': c['meta_names']} if 'meta_names' in c else {}), 'beside': beside, 'books': [b['k'] for b in books if b.get('paged')]})
    L = w['layers']
    row = {'id': wid, 'name': sname, 'en': said, 'group': group(w['name']), 'n': len(passages),
           'divisions': [[d for d in s['divisions'].values() if d] for s in schemes],
           'accented': int(any(l['accented'] * 2 > len(passages) for l in L.values()))}
    return wid, row, books


def main():
    made = {x['id']: x['made'] for x in yaml.safe_load((DATA / 'catalogue/companions.yaml').read_text()) if 'made' in x}
    index = read(SRC / 'index.json')
    assert index['format'] == 2, 'the reader has a new form: see its docs/READER.md'
    if OUT.exists():
        shutil.rmtree(OUT)
    jobs = [(w, made) for v in index['vedas'] for s in v['shakhas'] for w in s['works']]
    with ProcessPoolExecutor() as pool:
        done = {wid: (row, books) for wid, row, books in pool.map(work, jobs)}
    vedas = []
    for v in index['vedas']:
        shakhas = []
        for s in v['shakhas']:
            rows = [done[w['id']] for w in s['works']]
            m = re.match(r'Of (?:the )?(.*), no one śākhā', s['name'])
            name = m[1].replace('Black ', 'kṛṣṇa ').replace('White ', 'śukla ') if m else s['name'].replace('Vājasaneyi ', '')
            shakhas.append({'id': s['id'], **({'en': 'of no one Veda'} if s['name'] == 'Of no one Veda' else {'name': name.lower()}),
                            'works': [r for r, _ in rows], 'books': [b for _, bs in rows for b in bs], 'wanting': s['wanting']})
        vedas.append({'id': v['id'], 'name': v['name'].lower(), 'shakhas': shakhas})
    for f in (DATA / 'catalogue/scripts').glob('*.yaml'):
        (OUT / 'scripts').mkdir(parents=True, exist_ok=True)
        shutil.copy(f, OUT / 'scripts' / f.name)
    h = hashlib.sha256()
    for f in sorted(OUT.rglob('*')):
        if f.is_file():
            h.update(str(f.relative_to(OUT)).encode() + f.read_bytes())
    write(OUT / 'index.json', {'version': h.hexdigest()[:10], 'groups': GROUPS, 'vedas': vedas})
    files = [f for f in OUT.rglob('*') if f.is_file()]
    print(f'{len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.0f} MB, largest {max(f.stat().st_size for f in files) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
