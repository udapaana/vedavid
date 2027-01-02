"""Makes the fonts of the site, one for each script, each holding every sign its script shows.

  python3 scripts/fonts.py          needs fonttools and brotli

devanāgarī and telugu from Tiro, roman from Spectral, English from Space Mono, as Google Fonts has them; the signs that these lack are drawn in from
Tiro Devanagari, Noto Serif Devanagari or the font's own letters, and given the places where they attach. What no face of ours
would hold (a stray Tamil or Arabic letter in a printed note) comes from Noto, in small files that load only when met.
Writes static/fonts/*.woff2, src/lib/fonts.css, and scripts/held.json, which `bun run test` reads.
"""
import hashlib, io, json, os, re, sys, unicodedata as U, urllib.request
from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'static/fonts')
CACHE = os.environ.get('FONTS', os.path.join(ROOT, 'node_modules/.cache/fonts'))
GF = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'


OWNERS = set()


def licence():
    f = os.path.join(CACHE, 'OFL.txt')
    if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(GF + 'spectral/OFL.txt').read())
    return f


def get(path, only=None):
    f = os.path.join(CACHE, os.path.basename(path).split('%5B')[0].split('[')[0])
    if not os.path.exists(f):
        os.makedirs(CACHE, exist_ok=True)
        print('fetching', path)
        with urllib.request.urlopen(GF + path) as r, open(f, 'wb') as o:
            o.write(r.read())
    t = TTFont(f); OWNERS.add(t['name'].getDebugName(0))
    if only is not None:
        only = only & set(t.getBestCmap())
        if not only: return None
        o = subset.Options(); o.layout_features = ['*']; z = subset.Subsetter(o); z.populate(unicodes=only); z.subset(t)
    return instantiateVariableFont(t, {a.axisTag: a.defaultValue for a in t['fvar'].axes}) if 'fvar' in t else t


def box(f, g):
    s = f.getGlyphSet(); p = BoundsPen(s); s[g].draw(p)
    return p.bounds or (0, 0, 0, 0)


def copy(src, g, dst, name, tr=(1, 0, 0, 1, 0, 0), width=None):
    """Draw a glyph of one font into another."""
    gs = src.getGlyphSet(); pen = TTGlyphPen(None); rec = DecomposingRecordingPen(gs); gs[g].draw(rec)
    rec.replay(TransformPen(Cu2QuPen(pen, 1, reverse_direction=False), Transform(*tr)))
    new = name not in dst.getGlyphOrder()
    if new: dst.setGlyphOrder(dst.getGlyphOrder() + [name])
    dst['glyf'].glyphs[name] = pen.glyph(); dst['glyf'].glyphOrder = dst.getGlyphOrder()
    dst['hmtx'].metrics[name] = (round(gs[g].width * tr[0]) if width is None else width, 0)
    b = box(dst, name); dst['hmtx'].metrics[name] = (dst['hmtx'].metrics[name][0], round(b[0]))
    dst['maxp'].numGlyphs = len(dst.getGlyphOrder())
    return name


def cmap(f, c, g):
    for t in f['cmap'].tables:
        if t.isUnicode() and (c < 0x10000 or t.format == 12): t.cmap[c] = g


def uncmap(f, c):
    for t in f['cmap'].tables: t.cmap.pop(c, None)


def cover(cov, glyph, order):
    """Put a glyph into a coverage, in the order of the font's glyphs; where it now stands."""
    cov.glyphs = sorted(set(cov.glyphs) | {glyph}, key=order.__getitem__)
    return cov.glyphs.index(glyph)


def anchor(x, y):
    a = ot.Anchor(); a.Format = 1; a.XCoordinate = round(x); a.YCoordinate = round(y); return a


def as_mark(f, name, model, shift=0):
    """Let a sign attach wherever another does. `shift`: how much farther out the next sign must stand."""
    order = {g: i for i, g in enumerate(f.getGlyphOrder())}
    for l in f['GPOS'].table.LookupList.Lookup:
        for s in l.SubTable:
            s = getattr(s, 'ExtSubTable', s)
            if s.LookupType not in (4, 5, 6): continue
            cov, arr = (s.Mark1Coverage, s.Mark1Array) if s.LookupType == 6 else (s.MarkCoverage, s.MarkArray)
            if model in cov.glyphs and name not in cov.glyphs:
                m = arr.MarkRecord[cov.glyphs.index(model)]; r = ot.MarkRecord(); r.Class = m.Class
                r.MarkAnchor = anchor(m.MarkAnchor.XCoordinate, m.MarkAnchor.YCoordinate)
                arr.MarkRecord.insert(cover(cov, name, order), r); arr.MarkCount = len(arr.MarkRecord)
            if s.LookupType == 6 and model in s.Mark2Coverage.glyphs and name not in s.Mark2Coverage.glyphs:
                m = s.Mark2Array.Mark2Record[s.Mark2Coverage.glyphs.index(model)]; r = ot.Mark2Record()
                r.Mark2Anchor = [a and anchor(a.XCoordinate, a.YCoordinate + shift) for a in m.Mark2Anchor]
                s.Mark2Array.Mark2Record.insert(cover(s.Mark2Coverage, name, order), r); s.Mark2Array.Mark2Count = len(s.Mark2Array.Mark2Record)
    g = f['GDEF'].table
    g.GlyphClassDef.classDefs[name] = 3
    if g.MarkAttachClassDef and model in g.MarkAttachClassDef.classDefs: g.MarkAttachClassDef.classDefs[name] = g.MarkAttachClassDef.classDefs[model]
    for c in (getattr(g, 'MarkGlyphSetsDef', None) and g.MarkGlyphSetsDef.Coverage) or []:
        if model in c.glyphs: cover(c, name, order)


def raised(f, letters, scale=.62, top=None):
    """The small raised letters, from the font's own."""
    cm = f.getBestCmap(); cap = top or f['OS/2'].sCapHeight
    for c, a in letters.items():
        if ord(c) in cm: continue
        g = cm.get(ord(a))
        if g: cmap(f, ord(c), copy(f, g, f, 'raised' + '%04X' % ord(c), (scale, 0, 0, scale, 0, cap - f['OS/2'].sxHeight * scale)))


RAISED = {c: U.normalize('NFKD', c) for c in map(chr, [*range(0x2b0, 0x2b9), 0x1d43, 0x1d47, 0x1d48, 0x1d49, 0x1d4d, 0x1d4f, 0x1d50, 0x1d52, 0x1d56, 0x1d57, 0x1d58, 0x1d5b, 0x1d9c, 0x1da0, 0x1dbb, 0x2071, 0x207b, 0x207d, 0x207e, 0x207f])}
RAISED = {c: a for c, a in RAISED.items() if len(a) == 1}
ABOVE = [0x35e, 0x945, 0x951, 0x953, 0x954, 0x900, 0x901, 0x902, 0x30d, 0x1cd0, 0x1cd1, 0x1cd2, 0x1cda, 0x1cdb, 0x1ce0, 0x1cf4, *range(0xa8e0, 0xa8f2)]
BELOW = [0x952, 0x957, *range(0x1cd4, 0x1cda), *range(0x1cdc, 0x1ce0), 0x1ced]


def devanagari(tiro, noto):
    f = tiro; cm = f.getBestCmap()
    cmap(f, 0x30d, cm[0x951])  # the upright stroke of Kaṭha and Maitrāyaṇa printing is the same stroke
    n = noto.getBestCmap(); u, a = box(f, cm[0x951]), box(f, cm[0x952])
    k = .9
    b = box(noto, n[0x953]); m = (u[0] + u[2]) / 2
    cmap(f, 0x953, copy(noto, n[0x953], f, 'dGrave', (k, 0, 0, k, m - k * (b[0] + b[2]) / 2, u[1] - k * b[1]), 0)); as_mark(f, 'dGrave', cm[0x951])
    b = box(noto, n[0x957]); m = (a[0] + a[2]) / 2
    cmap(f, 0x957, copy(noto, n[0x957], f, 'dSignUue', (k, 0, 0, k, m - k * (b[0] + b[2]) / 2, a[3] - k * b[3]), 0)); as_mark(f, 'dSignUue', cm[0x952], -k * (b[3] - b[1]) + 52)
    for c, name in ((0x954, 'dAcute'), (0x93a, 'dSignOe')):
        b = box(noto, n[c]); cmap(f, c, copy(noto, n[c], f, name, (k, 0, 0, k, (u[0] + u[2]) / 2 - k * (b[0] + b[2]) / 2, u[1] - k * b[1]), 0)); as_mark(f, name, cm[0x951])
    cmap(f, 0x32b, 'dSignUue'); cmap(f, 0x352, cm[0x900])
    as_mark(f, copy(f, cm[0x1cd2], f, 'dLongOver', (1.5, 0, 0, 1, 140, 0), 0), cm[0x951]); cmap(f, 0x35e, 'dLongOver')
    brackets(f)
    h, hn = box(f, cm[0x91c]), box(noto, n[0x91c]); s = (h[3] - h[1]) / (hn[3] - hn[1])
    cmap(f, 0x97c, copy(noto, n[0x97c], f, 'dJja', (s, 0, 0, s, 0, h[3] - s * hn[3])))
    order = {g: i for i, g in enumerate(f.getGlyphOrder())}
    for l in f['GPOS'].table.LookupList.Lookup:
        for s in l.SubTable:
            s = getattr(s, 'ExtSubTable', s)
            if s.LookupType == 4 and cm[0x91c] in s.BaseCoverage.glyphs:
                r = ot.BaseRecord(); r.BaseAnchor = [x and anchor(x.XCoordinate, x.YCoordinate) for x in s.BaseArray.BaseRecord[s.BaseCoverage.glyphs.index(cm[0x91c])].BaseAnchor]
                s.BaseArray.BaseRecord.insert(cover(s.BaseCoverage, 'dJja', order), r); s.BaseArray.BaseCount = len(s.BaseArray.BaseRecord)
    f['GDEF'].table.GlyphClassDef.classDefs['dJja'] = 1
    # a visarga whose stroke stands under the syllable before it
    v = box(f, cm[0x903])
    cmap(f, 0xe903, copy(f, cm[0x903], f, 'dVisargaAfterStroke', width=v[2] + v[0])); f['GDEF'].table.GlyphClassDef.classDefs['dVisargaAfterStroke'] = 1
    raised(f, RAISED)
    return f


def brackets(f):
    """Signs beside which an accent may stand, so that one font must hold both."""
    m = get('notosansmath/NotoSansMath-Regular.ttf'); n = m.getBestCmap()
    for c in (0x27e8, 0x27e9, 0x25e6):
        if c not in f.getBestCmap(): cmap(f, c, copy(m, n[c], f, 's%04X' % c)); f['GDEF'].table.GlyphClassDef.classDefs['s%04X' % c] = 1


def telugu(tiro, deva):
    f = tiro; cm = f.getBestCmap(); d = deva.getBestCmap(); u, a = box(f, cm[0x951]), box(f, cm[0x952])
    cmap(f, 0x30d, cm[0x951])
    for group, model, edge in ((ABOVE, cm[0x951], u[1]), (BELOW, cm[0x952], a[3])):
        h = box(f, model)
        for c in group:
            if c in f.getBestCmap() or c not in d: continue
            b = box(deva, d[c]); name = 'v%04X' % c
            cmap(f, c, copy(deva, d[c], f, name, (1, 0, 0, 1, -(b[0] + b[2]) / 2, edge - (b[1] if group is ABOVE else b[3])), 0))
            as_mark(f, name, model, (b[3] - b[1]) - (h[3] - h[1]) if group is ABOVE else (h[3] - h[1]) - (b[3] - b[1]))
    cmap(f, 0x352, 'v0900'); cmap(f, 0x32b, 'v0957'); brackets(f)
    for c in [*range(0x1cd0, 0x1cfb), *range(0xa8f2, 0xa8fe), 0x970, 0x971, 0x950, 0x949, 0xe903]:  # those that stand in the line
        if c in f.getBestCmap() or c not in d: continue
        name = 'v%04X' % c; cmap(f, c, copy(deva, d[c], f, name)); f['GDEF'].table.GlyphClassDef.classDefs[name] = 3 if U.category(chr(c)) == 'Mn' else 1
    if 0xc03 in f.getBestCmap(): cmap(f, 0xe903, copy(f, f.getBestCmap()[0xc03], f, 'tVisargaAfterStroke')); f['GDEF'].table.GlyphClassDef.classDefs['tVisargaAfterStroke'] = 1
    raised(f, RAISED)
    places(f, cm[0x951], cm[0x952])
    return f


def places(f, up, down):
    """Tiro Telugu gives an accent its place on the consonants alone, and a low one, clear of any letter written beneath.
    Here every letter and figure has a place, and the stroke goes low only where a letter does stand beneath."""
    order = {g: i for i, g in enumerate(f.getGlyphOrder())}; gdef = f['GDEF'].table.GlyphClassDef.classDefs
    boxes = {g: box(f, g) for g in order}; deep = lambda g: boxes[g][1] < -250; below = []
    for l in f['GPOS'].table.LookupList.Lookup:
        for s in l.SubTable:
            s = getattr(s, 'ExtSubTable', s)
            if s.LookupType != 4 or not {up, down} & set(s.MarkCoverage.glyphs): continue
            low = down in s.MarkCoverage.glyphs; below += s.MarkCoverage.glyphs if low else []
            ys = [[r.BaseAnchor[i].YCoordinate for r in s.BaseArray.BaseRecord if r.BaseAnchor[i]] for i in range(s.ClassCount)]
            if low:
                for g, r in zip(s.BaseCoverage.glyphs, s.BaseArray.BaseRecord):
                    for a in r.BaseAnchor:
                        if a: a.YCoordinate = -260 if deep(g) else 0
            for g in order:
                if g in s.BaseCoverage.glyphs or gdef.get(g) == 3 or boxes[g] == (0, 0, 0, 0) or f['hmtx'].metrics[g][0] == 0: continue
                b = boxes[g]; r = ot.BaseRecord()
                r.BaseAnchor = [anchor((b[0] + b[2]) / 2, (-260 if deep(g) else 0) if low else (max(set(y), key=y.count) if y else 0)) for y in ys]
                s.BaseArray.BaseRecord.insert(cover(s.BaseCoverage, g, order), r); s.BaseArray.BaseCount = len(s.BaseArray.BaseRecord)
    under = [g for g in order if deep(g) and g not in below and (gdef.get(g) == 3 or f['hmtx'].metrics[g][0] == 0 or '.p' in g or '.sub' in g)]
    over = [g for g in order if gdef.get(g) == 3 and boxes[g][1] > 300]
    graft(f, f"""@B=[{' '.join(sorted(set(below)))}]; @S=[{' '.join(under)}]; @O=[{' '.join(over)}];
lookup drop {{ pos @B <0 -260 0 0>; }} drop;
feature blwm {{ pos @S @B' lookup drop; pos @S @O @B' lookup drop; pos @B' lookup drop @S; }} blwm;""", 'GPOS', set())


def roman(spectral, deva):
    """Spectral with every accent of ours, above and below, and a place for it on every letter and figure."""
    f = spectral; cm = f.getBestCmap(); d = deva.getBestCmap(); GAP = 72
    gdef = f['GDEF'].table.GlyphClassDef.classDefs
    def mk(c, src, g, tr): name = 'm%04X' % c; cmap(f, c, copy(src, g, f, name, tr, 0)); gdef[name] = 3
    mac = box(f, cm[0x304]); stroke = mac[3] - mac[1]
    def bars(c, xs, lo, hi):
        p = TTGlyphPen(None)
        for x in xs: p.moveTo((x - 24, lo)); p.lineTo((x - 24, hi)); p.lineTo((x + 24, hi)); p.lineTo((x + 24, lo)); p.closePath()
        name = 'm%04X' % c; f.setGlyphOrder(f.getGlyphOrder() + [name]); f['glyf'].glyphs[name] = p.glyph(); f['glyf'].glyphOrder = f.getGlyphOrder()
        f['hmtx'].metrics[name] = (0, xs[0] - 24); f['maxp'].numGlyphs = len(f.getGlyphOrder()); cmap(f, c, name); gdef[name] = 3
    bars(0x30d, [0], 540, 745); bars(0x30e, [-55, 55], 540, 745)
    r = box(f, cm[0x30a]); mk(0x325, f, cm[0x30a], (.9, 0, 0, .9, 0, -90 - .9 * r[3]))
    b = box(deva, d[0x901]); mk(0x310, deva, d[0x901], (.8, 0, 0, .8, -.4 * (b[0] + b[2]), 540 - .8 * b[1]))
    if 0x342 not in cm: t = box(f, cm[0x303]); mk(0x342, f, cm[0x303], (1, 0, 0, 1, 0, 0))
    for group, top in ((ABOVE, 1), (BELOW, 0)):
        for c in group:
            if c in f.getBestCmap() or c not in d: continue
            b = box(deva, d[c]); k = .85; mk(c, deva, d[c], (k, 0, 0, k, -k * (b[0] + b[2]) / 2, (540 - k * b[1]) if top else (-90 - k * b[3])))
    for c in [*range(0x1cd0, 0x1cfb), *range(0xa8f2, 0xa8fe), 0x970, 0x971]:
        if c in f.getBestCmap() or c not in d: continue
        name = 'v%04X' % c; cmap(f, c, copy(deva, d[c], f, name, (.9, 0, 0, .9, 0, 0))); gdef[name] = 3 if U.category(chr(c)) == 'Mn' else 1
    cmap(f, 0x352, 'm0900'); cmap(f, 0x32b, 'm0957'); brackets(f)
    cmap(f, 0xe903, cm[ord('ḥ')])
    raised(f, RAISED)
    # letters with a mark of their own that Spectral has not drawn
    for c, (base, mark) in {'ṝ': ('ṛ', 0x304), 'ḹ': ('ḷ', 0x304), 'ḣ': ('h', 0x307), 'ṁ': ('m', 0x307), 'ḿ': ('m', 0x301), 'ǵ': ('g', 0x301), 'ḱ': ('k', 0x301), 'ṅ': ('n', 0x307), 'ḵ': ('k', 0x331), 'ḇ': ('b', 0x331), 'ḳ': ('k', 0x323), 'ẓ': ('z', 0x323), 'ṯ': ('t', 0x331), 'ḻ': ('l', 0x331), 'ṟ': ('r', 0x331), 'ẖ': ('h', 0x331)}.items():
        cc = f.getBestCmap()
        if ord(c) in cc or ord(base) not in cc: continue
        g, m = cc[ord(base)], cc[mark]; gb, mb = box(f, g), box(f, m); gs = f.getGlyphSet(); pen = TTGlyphPen(None)
        dy = max(0, gb[3] + GAP - mb[1]) if mark in (0x304, 0x307, 0x301) else min(0, gb[1] - GAP - mb[3])
        rec = DecomposingRecordingPen(gs); gs[g].draw(rec); rec.replay(pen)
        rec = DecomposingRecordingPen(gs); gs[m].draw(rec); rec.replay(TransformPen(pen, (1, 0, 0, 1, (gb[0] + gb[2]) / 2 - (mb[0] + mb[2]) / 2, dy)))
        name = 'u%04X' % ord(c); w = f['hmtx'].metrics[g][0]; f.setGlyphOrder(f.getGlyphOrder() + [name]); f['glyf'].glyphs[name] = pen.glyph(); f['glyf'].glyphOrder = f.getGlyphOrder()
        f['hmtx'].metrics[name] = (w, 0); f['hmtx'].metrics[name] = (w, round(box(f, name)[0])); f['maxp'].numGlyphs = len(f.getGlyphOrder()); cmap(f, ord(c), name); gdef[name] = 1
    # the places: one rule for all, from what is drawn
    cm = f.getBestCmap(); over, under = [], []
    for c, g in cm.items():
        if gdef.get(g) != 3: continue
        b = box(f, g)
        if b == (0, 0, 0, 0): continue
        (over if b[1] > 300 else under if b[3] < 100 else []).append(g)
    over, under = sorted(set(over)), sorted(set(under)); x0 = f['OS/2'].sxHeight
    fea = []
    for g in over: b = box(f, g); fea.append(f'markClass {g} <anchor {round((b[0] + b[2]) / 2)} {round(b[1] - GAP)}> @OVER;')
    for g in under: b = box(f, g); fea.append(f'markClass {g} <anchor {round((b[0] + b[2]) / 2)} {round(b[3] + GAP)}> @UNDER;')
    fea.append('feature mark {')
    for g in dict.fromkeys([*cm.values(), 'idotless', 'jdotless']):
        if g not in f.getGlyphOrder() or gdef.get(g) == 3: continue
        b = box(f, g)
        if b == (0, 0, 0, 0): continue
        x = round((b[0] + b[2]) / 2)
        fea.append(f'  pos base {g} <anchor {x} {round(max(b[3], x0))}> mark @OVER <anchor {x} {round(min(b[1], 0))}> mark @UNDER;')
    fea.append('} mark;\nfeature mkmk {')
    fea.append('lookup up { lookupflag MarkAttachmentType @OVER;'); fea += [f'  pos mark {g} <anchor {round((box(f, g)[0] + box(f, g)[2]) / 2)} {round(box(f, g)[3] - 10)}> mark @OVER;' for g in over]; fea.append('} up;')
    fea.append('lookup down { lookupflag MarkAttachmentType @UNDER;'); fea += [f'  pos mark {g} <anchor {round((box(f, g)[0] + box(f, g)[2]) / 2)} {round(box(f, g)[1] + 10)}> mark @UNDER;' for g in under]; fea.append('} down;\n} mkmk;')
    graft(f, '\n'.join(fea), 'GPOS', {'mark', 'mkmk'})
    i, di = cm[ord('i')], 'idotless'
    graft(f, f"@O=[{' '.join(over)}]; @U=[{' '.join(under)}];\nfeature ccmp {{ lookup dotless {{ sub {i}' @O by {di}; sub {i}' @U @O by {di}; sub {i}' @U @U @O by {di}; }} dotless; }} ccmp;", 'GSUB', set())
    return f


def graft(f, fea, tag, instead):
    """Add lookups to a table and keep the rest of it. The features named in `instead` lose what they had."""
    b = io.BytesIO(); f.save(b); t = TTFont(b)
    if tag == 'GPOS': del t['GDEF'], t['GPOS']
    addOpenTypeFeaturesFromString(t, fea, tables=[tag] + (['GDEF'] if tag == 'GPOS' else []))
    new, old = t[tag].table, f[tag].table; n = len(old.LookupList.Lookup)
    mine = {}
    for r in new.FeatureList.FeatureRecord: mine.setdefault(r.FeatureTag, set()).update(r.Feature.LookupListIndex)
    for l in new.LookupList.Lookup:  # a chained rule names its lookup by number
        for s in l.SubTable:
            s = getattr(s, 'ExtSubTable', s)
            for r in records(s) if s.LookupType == (6 if tag == 'GSUB' else 8) else []: r.LookupListIndex += n
    old.LookupList.Lookup += new.LookupList.Lookup; old.LookupList.LookupCount = len(old.LookupList.Lookup)
    have = {r.FeatureTag for r in old.FeatureList.FeatureRecord}; assert set(mine) <= have, (mine.keys(), have)
    for r in old.FeatureList.FeatureRecord:
        if r.FeatureTag in mine:
            keep = [] if r.FeatureTag in instead else r.Feature.LookupListIndex
            r.Feature.LookupListIndex = sorted([*keep, *(i + n for i in mine[r.FeatureTag])]); r.Feature.LookupCount = len(r.Feature.LookupListIndex)
    if tag == 'GPOS':
        c = 'GDEF' in t and t['GDEF'].table.MarkAttachClassDef
        assert not (c and any(l.LookupFlag >> 8 for l in old.LookupList.Lookup[:n]))
        if c: f['GDEF'].table.MarkAttachClassDef = c


def records(s):
    k = 'PosLookupRecord' if s.LookupType == 8 else 'SubstLookupRecord'; n = 'Pos' if s.LookupType == 8 else 'Sub'
    if s.Format == 3: return getattr(s, k)
    a, b = ('ChainPosRuleSet', 'ChainPosRule') if n == 'Pos' else ('ChainSubRuleSet', 'ChainSubRule')
    if s.Format == 2: a, b = a.replace('Rule', 'Class'), b.replace('Rule', 'ClassRule')
    return [r for x in getattr(s, a) if x for y in getattr(x, b) for r in getattr(y, k)]


def write(f, name, keep=None, ring=False):
    """In woff2, without the dotted circle: a browser draws that, where a font holds it, in the middle of the source's own signs."""
    if not ring: uncmap(f, 0x25cc)
    b = io.BytesIO(); f.save(b); f = TTFont(b)
    o = subset.Options(); o.layout_features = ['*']; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True; o.glyph_names = False; o.hinting = False; o.drop_tables += ['DSIG', 'STAT', 'meta']
    s = subset.Subsetter(o); s.populate(unicodes=keep or list(f.getBestCmap())); s.subset(f)
    f.flavor = 'woff2'; f.save(os.path.join(OUT, name + '.woff2'))
    return sorted(f.getBestCmap())


# a stray sign or letter of another script, where a printed note has one
REST = [('notoserif', 'NotoSerif%5Bwdth,wght%5D.ttf'), ('notoseriftamil', 'NotoSerifTamil%5Bwdth,wght%5D.ttf'), ('notoserifgujarati', 'NotoSerifGujarati%5Bwght%5D.ttf'), ('notoserifbengali', 'NotoSerifBengali%5Bwdth,wght%5D.ttf'),
        ('tirotelugu', 'TiroTelugu-Regular.ttf'), ('notoserifkannada', 'NotoSerifKannada%5Bwght%5D.ttf'), ('notoserifmalayalam', 'NotoSerifMalayalam%5Bwght%5D.ttf'), ('notoserifgurmukhi', 'NotoSerifGurmukhi%5Bwght%5D.ttf'), ('notonaskharabic', 'NotoNaskhArabic%5Bwght%5D.ttf'),
        ('notosansmath', 'NotoSansMath-Regular.ttf'), ('notosanssymbols2', 'NotoSansSymbols2-Regular.ttf'), ('notosanssymbols', 'NotoSansSymbols%5Bwght%5D.ttf'), ('notosansdevanagari', 'NotoSansDevanagari%5Bwdth,wght%5D.ttf'), ('notoserifsc', 'NotoSerifSC%5Bwght%5D.ttf'),
        *((d.lower(), d + '%5Bwdth,wght%5D.ttf') for d in ('NotoSerifArmenian', 'NotoSerifHebrew', 'NotoSerifSinhala', 'NotoSerifThai', 'NotoSerifLao', 'NotoSerifEthiopic', 'NotoSerifKhmer')), ('notoserifmyanmar', 'NotoSerifMyanmar-Regular.ttf'),
        *((d.lower(), d + '%5Bwght%5D.ttf') for d in ('NotoSerifOriya', 'NotoSerifTibetan', 'NotoSansCherokee', 'NotoSansMeeteiMayek', 'NotoEmoji')), ('notosanscanadianaboriginal', 'NotoSansCanadianAboriginal%5Bwght%5D.ttf'), ('notoserifgrantha', 'NotoSerifGrantha-Regular.ttf'), ('notomusic', 'NotoMusic-Regular.ttf')]


def ranges(cs):
    out = []
    for c in cs:
        if out and c == out[-1][1] + 1: out[-1][1] = c
        else: out.append([c, c])
    return ', '.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in out)


def main():
    os.makedirs(OUT, exist_ok=True)
    for x in os.listdir(OUT): os.remove(os.path.join(OUT, x))
    noto = get('notoserifdevanagari/NotoSerifDevanagari%5Bwdth,wght%5D.ttf'); D = lambda: get('tirodevanagarisanskrit/TiroDevanagariSanskrit-Regular.ttf')
    deva = devanagari(D(), noto)
    held = {}
    tel = telugu(get('tirotelugu/TiroTelugu-Regular.ttf'), deva); rom = roman(get('spectral/Spectral-Regular.ttf'), deva)
    held['devanagari'] = write(deva, 'devanagari'); held['telugu'] = write(tel, 'telugu')
    held['roman'] = write(rom, 'roman', [c for c in rom.getBestCmap() if not 0x400 <= c < 0x530])
    held['label'] = write(get('spacemono/SpaceMono-Regular.ttf'), 'label', [*range(0x20, 0x180), *range(0x1e00, 0x1f00), *range(0x2010, 0x2027), 0x2190, 0x2192, 0x2197])
    asked = {ord(c) for c in json.load(open(os.path.join(ROOT, 'scripts/shown.json')))}  # written by `bun run test`
    left = {c for c in asked if not all(c in held[k] for k in ('devanagari', 'telugu', 'roman'))} - set(held['devanagari']); rest = []
    for d, n in REST:
        f = get(f'{d}/{n}', left)
        if f: mine = sorted(left & set(f.getBestCmap())); rest.append((d, write(f, 'rest-' + d, mine, True))); left -= set(mine)
    held['rest'] = sorted({c for _, r in rest for c in r})
    css = '/* made by scripts/fonts.py */\n' + ''.join(f"@font-face {{ font-family: {k}; src: url(/fonts/{k}.woff2) format('woff2'); font-display: swap; }}\n" for k in ('devanagari', 'roman', 'telugu'))
    css += "/* English, small beside the Sanskrit */\n@font-face { font-family: label; src: url(/fonts/label.woff2) format('woff2'); font-display: swap; size-adjust: 78%; }\n"
    css += ''.join(f"@font-face {{ font-family: rest; src: url(/fonts/rest-{d}.woff2) format('woff2'); font-display: swap; unicode-range: {ranges(r)}; }}\n" for d, r in rest)
    stamp = lambda m: f"{m[0][:-1]}?{hashlib.md5(open(os.path.join(OUT, m[1]), 'rb').read()).hexdigest()[:8]})"  # kept for a year by the browser: a changed file has a new address
    css = re.sub(r'url\(/fonts/([\w-]+\.woff2)\)', stamp, css)
    open(os.path.join(OUT, 'OFL.txt'), 'w').write('These are altered and shortened versions of the fonts of:\n\n' + '\n'.join(sorted(OWNERS)) + '\n\n' + re.sub(r'(?s)^.*?(?=This Font Software is licensed)', '', open(licence()).read()))
    open(os.path.join(ROOT, 'src/lib/fonts.css'), 'w').write(css)
    json.dump({k: ranges(v) for k, v in held.items()}, open(os.path.join(ROOT, 'scripts/held.json'), 'w'), indent=1)
    for x in sorted(os.listdir(OUT)): print(x, os.path.getsize(os.path.join(OUT, x)))
    print('held nowhere:', ' '.join(f'{chr(c)!r} {c:04X}' for c in sorted(left) if not 0xe000 <= c < 0xf900))


main()
