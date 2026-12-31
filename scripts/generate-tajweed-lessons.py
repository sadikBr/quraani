#!/usr/bin/env python3
"""
The examples of the tajweed lessons, taken from the Quran text bundled with the app and drawn once.

Reads `scripts/tajweed-lessons.source.json`: words (an ayah in the numbering of Hafs, the words
looked for in it, and what is marked in them) and whole ayahs to find a ruling in. Finds each in the
Warsh and the Hafs text, works out where the ruling lies from the letters themselves, shapes every
word with the bundled mushaf fonts, and writes `assets/tajweed/lessons-v1.json`: the words, their
places, and the outlines of the letters. The lessons draw them as shapes, so one letter of a word
can have a colour of its own: React Native on Android breaks the joining of letters between runs of
different colours, and a web view for each example is slow to scroll.

    pip install uharfbuzz fonttools
    python3 scripts/generate-tajweed-lessons.py
"""
import json, re, sys
from pathlib import Path
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = json.loads((ROOT / 'scripts/tajweed-lessons.source.json').read_text('utf-8'))
MUSHAF = {'hafs': 'mushaf-2', 'warsh': 'mushaf-4'}
FONTS = {'hafs': 'UthmanicHafs_V22.ttf', 'warsh': 'UthmanicWarsh_V21.ttf'}

SUKUN = '\u06E1\u0652'
SMALL_MIM = '\u06E2\u06ED'
TANWIN, OPEN_TANWIN = '\u064B\u064C\u064D', '\u0657\u065E\u0656'
# The dot under an inclined letter stands for its vowel.
HARAKAT = '\u064E\u064F\u0650\u0651\u06EA' + TANWIN + OPEN_TANWIN
# An alif that carries no hamza of its own: a wasl's, or in Warsh one whose hamza's vowel moved (naql).
BARE_ALIF = 'ا\u0671'
HAMZA = 'ءأإؤئآ\u0654'
RULING = {**{c: 'izhar' for c in 'ءهعحغخ'}, **{c: 'idghamGhunna' for c in 'ينمو'}, **{c: 'idghamPlain' for c in 'لر'}, 'ب': 'iqlab',
          **{c: 'ikhfa' for c in 'صذثكجشقسدطزفتضظ'}}
assert len(RULING) == 28

is_mark = lambda c: '\u0610' <= c <= '\u061A' or '\u064B' <= c <= '\u065F' or c == '\u0670' or '\u06D6' <= c <= '\u06ED' or '\u08D3' <= c <= '\u08FF' or c == '\u0640'
is_letter = lambda c: '\u0620' <= c <= '\u06D3' and not is_mark(c) or c in BARE_ALIF

def skeleton(text):
    """The letters alone, as both riwayat write them: without marks, hamzas and alifs."""
    text = ''.join(c for c in text if is_letter(c))
    return re.sub('[اأإآءٱ' + BARE_ALIF + ']', '', text).translate(str.maketrans('ىےئؤةٮٯ', 'يييوهبق'))

def bundled_spelling(text, riwayah):
    """As the app spells it for its fonts (`toBundledSpelling` in src/lib/quranpedia/encoding.ts)."""
    if riwayah == 'warsh':
        for a, b in (('\u0622\u0653', '\u0627\u0670\u0653'), ('\u065C\u0640', '\u06EA'), ('\u0878([\u064B-\u0652]*)', '\u0627\\1\u06DF'), ('\u0887([\u064B-\u0652]*)\u0627', '\u0627\u06DF\\1')): text = re.sub(a, b, text)
        text = text.translate({0x870: '\u0627\u064E', 0x872: '\u0627\u064F', 0x873: '\u0627\u06DF', 0x874: '\u0627\u0650', 0x876: '\u0627\u06EC', 0x879: '\u0627\u06EA', 0x887: '\u06DF', 0x888: '\u06DF', 0x8C9: '\u06E6', 0x8CC: '\u06D6', 0x65C: '\u06EA', 0x6D1: '\u06E7'})
    if riwayah == 'hafs': text = text.translate({0x65C: '\u06EA', 0x6E3: None})
    return text.translate({0x8F0: '\u0657', 0x8F1: '\u065E', 0x8F2: '\u0656'})
def load(riwayah):
    data = json.loads((ROOT / f'assets/quran/{MUSHAF[riwayah]}.json').read_text('utf-8'))
    return {(s['id'], a[1]): (bundled_spelling(a[3], riwayah), a[7]) for s in data['surahs'] for a in s['ayahs']}
TEXT = {r: load(r) for r in MUSHAF}

def places(riwayah, reference):
    """The ayahs a Hafs reference stands for in an edition: more than one where Warsh divides it."""
    surah, ayah = map(int, reference.split(':'))
    return [(surah, ayah)] if riwayah == 'hafs' else [k for k, (_, hafs) in TEXT['warsh'].items() if k[0] == surah and ayah in hafs]

def letters(words):
    """The letters of some words, each with its word, its place in it, and its marks."""
    out = []
    for w, word in enumerate(words):
        for i, c in enumerate(word):
            if is_letter(c): out.append([w, i, c, ''])
            elif c == '\u0654' and (word[i - 1] == '\u0640' or not out): out.append([w, i, 'ء', ''])      # a hamza that sits on a line of its own
            elif out and out[-1][0] == w: out[-1][3] += c
    return out

def nun_rulings(words, riwayah):
    """Every noon sakinah and tanween with a letter after it: its ruling, and the places of the two."""
    found, ls = [], letters(words)
    for n, (w, i, c, marks) in enumerate(ls):
        tanwin = any(m in marks for m in TANWIN + OPEN_TANWIN) or (any(m in marks for m in SMALL_MIM) and c != 'ن')
        sakin = c == 'ن' and not any(m in marks for m in HARAKAT)
        if not (tanwin or sakin): continue
        after = ls[n + 1:]
        # The alif written after a tanween is not said.
        if tanwin and after and after[0][0] == w: after = after[1:]
        if not after: continue
        nw, ni, nc, nmarks = after[0]
        if nc in BARE_ALIF: continue                       # it takes a vowel to join (a wasl), or the hamza's (naql)
        if '\u06DC' in marks: continue                     # Hafs pauses on it
        letter = 'ء' if nc in HAMZA else {'ى': 'ي', 'ے': 'ي'}.get(nc, nc)
        ruling = RULING[letter]
        if ruling.startswith('idgham') and nw == w: ruling = 'izhar'          # الدنيا and its like
        check(words, riwayah, ruling, c, marks, tanwin, nw == w)
        found.append((ruling, [(w, i), (nw, ni)], letter))
    return found

def check(words, riwayah, ruling, c, marks, tanwin, inside):
    """The mushaf's own spelling says the ruling too: it must agree."""
    if ruling == 'iqlab': ok = any(m in marks for m in SMALL_MIM)
    elif ruling == 'izhar': ok = any(m in marks for m in (TANWIN if tanwin else SUKUN))
    else: ok = any(m in marks for m in OPEN_TANWIN) if tanwin else (riwayah == 'warsh' or not any(m in marks for m in SUKUN))
    if not ok: raise SystemExit(f'{riwayah}: the spelling of «{" ".join(words)}» does not say {ruling}')

COLOURS = json.loads((ROOT / 'assets/tajweed/warsh-azraq-v1.json').read_text('utf-8'))
def coloured(place, rules):
    """The words of a Warsh ayah as the examples have them, each with its characters the coloured mushaf gives one of some rules."""
    text = TEXT['warsh'][place][0]; rule = [None] * len(text)
    for a, b, n in COLOURS['ayahs'][f'{place[0]}:{place[1]}'][1]: rule[a:b] = [COLOURS['rules'][n]] * (b - a)
    for i, c in enumerate(text):                           # the marks on a coloured letter go with it
        if i and rule[i] is None and is_mark(c) and clean(c) and c not in '\u0640\u0654': rule[i] = rule[i - 1]
    out = []
    for word in re.finditer(r'\S+', text):
        kept = [i for i in range(word.start(), word.end()) if clean(text[i])]; plain = ''.join(text[i] for i in kept)
        if skeleton(plain) or is_letter(plain[:1] or ' '): out.append((plain, {n for n, i in enumerate(kept) if rule[i] in rules}))
    return out

MADDAH = '\u0653'
def whole(words, w, i):
    """A letter and the marks on it."""
    j = i + 1
    while j < len(words[w]) and not is_letter(words[w][j]): j += 1
    return {(w, k) for k in range(i, j)}

def by_letters(words, spec):
    """What a spec finds in the letters and signs themselves, or nothing where it is of another kind."""
    ls = letters(words); found = []
    if spec == 'ends':                                     # the last letter of a word and the first of the next
        for w in range(len(words) - 1): found += [[l for l in ls if l[0] == w][-1], [l for l in ls if l[0] == w + 1][0]]
    elif spec in ('mimIkhfa', 'mimIdgham'):
        for a, b in zip(ls, ls[1:]):
            if a[2] == 'م' and b[2] == {'mimIkhfa': 'ب', 'mimIdgham': 'م'}[spec] and not any(m in a[3] for m in HARAKAT): found += [a, b]
    elif spec == 'qalqala': found = [l for n, l in enumerate(ls) if l[2] in 'قطبجد' and (any(m in l[3] for m in SUKUN) or n == len(ls) - 1)]
    elif spec == 'al':                                     # the lam of «ال» and the letter it meets
        for w in range(len(words)):
            own = [l for l in ls if l[0] == w]; n = next(n for n, l in enumerate(own) if l[2] in BARE_ALIF and own[n + 1][2] == 'ل')
            found += own[n + 1:n + 3]
    elif spec == 'maddah':                                 # a letter of madd drawn out: with its sign over it, or a small one over the letter before
        marks = set()
        for w, word in enumerate(words):
            for i, c in enumerate(word):
                if c == MADDAH: marks |= {(w, i), (w, i - 1)} if word[i - 1] == '\u0670' or word[i - 1] in '\u06E5\u06E6' else whole(words, w, max(k for k in range(i) if is_letter(word[k])))
        return marks
    elif spec == 'mimIzhar':
        for a, b in zip(ls, ls[1:]):
            if a[2] == 'م' and b[2] not in 'بم' + BARE_ALIF and not any(m in a[3] for m in HARAKAT): found += [a, b]
    elif spec in ('qamari', 'shamsi'):                     # the words where the lam of «ال» is said, or is not
        for w in range(len(words)):
            own = [l for l in ls if l[0] == w]
            for a, l, x in zip(own, own[1:], own[2:]):
                if a[2] in BARE_ALIF and l[2] == 'ل' and (any(m in l[3] for m in SUKUN) if spec == 'qamari' else not l[3] and x[2] != 'ل' and '\u0651' in x[3]): found += [l, x]
    elif spec == 'allah': found = [l for l in ls if l[0] == len(words) - 1 and l[2] == 'ل']
    elif spec.startswith('signs:'): return {(w, i) for w, i in by_letters(words, 'signs') if w == int(spec[6:])}
    elif spec == 'signs': return {(w, i) for w, word in enumerate(words) for i, c in enumerate(word) if c in '\u06E5\u06E6'}
    elif spec.startswith('all:'): found = [l for l in ls if l[2] in spec[4:] or ('أ' in spec[4:] and l[2] in HAMZA)]
    elif spec.startswith('pick:'):                         # by place: the word, and the letter in it
        for at in spec[5:].split(','):
            w, n = map(int, at.split('.')); found.append([l for l in ls if l[0] == w][n])
    else: return None
    return set().union(*(whole(words, *l[:2]) for l in found)) if found else set()

def marked(words, spec, riwayah):
    """Which characters of each word are marked: a letter and the marks on it."""
    ls = letters(words)
    named = by_letters(words, spec)
    if named is not None:
        if not named: raise SystemExit(f'{riwayah}: no {spec} in «{" ".join(words)}»')
        return [{i for v, i in named if v == w} for w in range(len(words))]
    if spec == 'none': spots = []
    elif spec == 'last': spots = [ls[-1][:2]]
    elif spec.startswith('letter:'):
        letter, *at = spec[7:].split(':')
        same = [l for l in ls if l[2] == letter or (letter == 'ا' and l[2] in BARE_ALIF) or (letter == 'ي' and l[2] == 'ے') or (letter == 'أ' and l[2] in HAMZA)]
        if not same: raise SystemExit(f'{riwayah}: no {letter} in «{" ".join(words)}»')
        spots = [(same[-1] if at else same[0])[:2]]
    elif spec == 'nun':
        rulings = nun_rulings(words, riwayah); assert len(rulings) >= 1, words; spots = rulings[0][1]
    elif spec == 'naql':
        first = [l for l in ls if l[0] == 0]; end = first[-1] if first[-1][2] == 'ن' or any(m in first[-1][3] for m in TANWIN + OPEN_TANWIN) else first[-2]
        spots = [end[:2], [l for l in ls if l[0] == 1][0][:2]]
    else: raise SystemExit(spec)
    out = [set() for _ in words]
    for w, i in spots:
        out[w].add(i); j = i + 1
        while j < len(words[w]) and not is_letter(words[w][j]): out[w].add(j); j += 1
    return out

class Outline(BasePen):
    """A glyph as one path of relative steps, y pointing down, so that it can start anywhere."""
    def __init__(self, glyphs): super().__init__(glyphs); self.out, self.at, self.start, self.first = [], (0, 0), (0, 0), None
    def _step(self, op, *points):
        ps = [(round(x), -round(y)) for x, y in points]; x0, y0 = self.at
        self.out.append(op + ' '.join(f'{x - x0} {y - y0}' for x, y in ps)); self.at = ps[-1]
    def _moveTo(self, p):
        q = (round(p[0]), -round(p[1]))
        if self.first is None: self.first = self.at = q
        else: self._step('m', p)
        self.start = q
    def _lineTo(self, p): self._step('l', p)
    def _curveToOne(self, a, b, c): self._step('c', a, b, c)
    def _qCurveToOne(self, a, b): self._step('q', a, b)
    def _closePath(self): self.out.append('z'); self.at = self.start

class Drawer:
    def __init__(self, riwayah):
        path = ROOT / 'assets/fonts' / FONTS[riwayah]
        self.font = hb.Font(hb.Face(hb.Blob.from_file_path(str(path)))); self.tt = TTFont(path); self.set = self.tt.getGlyphSet(); self.names = self.tt.getGlyphOrder()
        self.upem = self.tt['head'].unitsPerEm; self.glyphs = {}
    def shape(self, text, apart=()):
        buffer = hb.Buffer(); buffer.add_str(text); buffer.direction, buffer.script, buffer.language = 'rtl', 'Arab', 'ar'
        buffer.cluster_level = hb.BufferClusterLevel.MONOTONE_CHARACTERS; hb.shape(self.font, buffer, {'liga': [(a, b, False) for a, b in apart]} if apart else None)
        clusters = sorted({g.cluster for g in buffer.glyph_infos}) + [len(text)]
        return buffer, clusters
    def word(self, text, marks):
        buffer, clusters = self.shape(text)
        # Two letters the font writes as one drawing (a dad on its ra), only one of them marked: written apart, so its colour is its own. A lam on its alif is always one.
        apart = [(a, b) for a, b in zip(clusters, clusters[1:]) if len(own := [c for c in range(a, b) if is_letter(text[c])]) > 1
                 and 0 < sum(c in marks for c in own) < len(own) and not (text[own[0]] == 'ل' and text[own[1]] in 'اأإآ')]
        if apart: buffer, clusters = self.shape(text, apart)
        x, out = 0, []
        for info, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
            if info.codepoint == 0: raise SystemExit(f'No letter for a sign of «{text}»')
            if self.outline(info.codepoint):
                own = range(info.cluster, clusters[clusters.index(info.cluster) + 1])
                out += [info.codepoint, x + pos.x_offset, -pos.y_offset, int(any(c in marks for c in own))]
            x += pos.x_advance
        return {'text': text, 'width': x, 'glyphs': out}
    def outline(self, gid):
        if gid not in self.glyphs:
            pen = Outline(self.set); self.set[self.names[gid]].draw(pen)
            self.glyphs[gid] = [*pen.first, ''.join(pen.out)] if pen.first else None
        return self.glyphs[gid]

DRAW = {r: Drawer(r) for r in FONTS}
def mashriqi(text): return text.replace('ے', 'ى').replace('آ', 'آ').replace('\u06DF', '\u06EC')
def draw(riwayah, words, marks):
    shown = {riwayah: [DRAW[riwayah].word(w, m) for w, m in zip(words, marks)]}
    # The Warsh text in the Hafs font, for those who read it so (`utils/quran-script.ts`): a letter becomes two at most, so its marks move with it.
    if riwayah == 'warsh':
        def moved(w, m):
            out, at = set(), 0
            for i, c in enumerate(w):
                size = len(mashriqi(c))
                if i in m: out |= set(range(at, at + size))
                at += size
            return out
        shown['mashriqi'] = [DRAW['hafs'].word(mashriqi(w), moved(w, m)) for w, m in zip(words, marks)]
    return shown

# A pause mark at a word's end is not part of the example, nor the sign of a new quarter.
clean = lambda word: re.sub('[\u06D6-\u06DB\u06DE\u06E9]', '', word)
def tokens(place, riwayah): return [w for w in (clean(w) for w in TEXT[riwayah][place][0].split()) if skeleton(w) or is_letter(w[:1] or ' ')]

def of(spec, riwayah): return spec[riwayah] if isinstance(spec, dict) else spec
def words_of(name, reference, wanted, spec, riwayah):
    spec = of(spec, riwayah); want = [skeleton(w) for w in wanted.split()]
    ayahs = places(riwayah, reference)
    for place in ayahs:
        have = tokens(place, riwayah); bare = [skeleton(w) for w in have]
        for i in range(len(have) - len(want) + 1):
            if bare[i:i + len(want)] == want:
                words = have[i:i + len(want)]
                if spec.startswith('colour:'):
                    shown = coloured(place, spec[7:].split('+'))[i:i + len(want)]; assert [w for w, _ in shown] == words, name
                    if not any(m for _, m in shown): raise SystemExit(f'{name}: the mushaf has no {spec} in it: {words}')
                    return {'ayahs': [list(place)], **draw(riwayah, words, [m for _, m in shown])}
                return {'ayahs': [list(place)], **draw(riwayah, words, marked(words, spec, riwayah))}
    raise SystemExit(f'{name}: «{wanted}» is not in {reference} ({riwayah}): {[tokens(p, riwayah) for p in ayahs]}')

def ayah_of(name, reference, spec, riwayah):
    spec = of(spec, riwayah); ayahs = places(riwayah, reference); words = [w for p in ayahs for w in tokens(p, riwayah)]
    marks, answers, others = [set() for _ in words], [], []
    named = [m for p in ayahs for _, m in coloured(p, spec[7:].split('+'))] if spec.startswith('colour:') else by_letters(words, spec) is not None and marked(words, spec, riwayah)
    if named:
        if not any(named): raise SystemExit(f'{name}: no {spec} in {reference} ({riwayah})')
        return {'ayahs': [list(p) for p in ayahs], 'answers': [[w] for w, m in enumerate(named) if m], **draw(riwayah, words, named)}
    if spec.startswith('letter:') or spec == 'ghunna':
        hits = [l for l in letters(words) if (l[2] in 'نم' and '\u0651' in l[3] if spec == 'ghunna' else l[2] in spec[7:])]
        spots = [[tuple(l[:2])] for l in hits]
    else:
        rulings = nun_rulings(words, riwayah); spots = [s for r, s, _ in rulings if r == spec]
        others = sorted({w for r, s, _ in rulings if r != spec for w, _ in s})
    if not spots: raise SystemExit(f'{name}: no {spec} in {reference} ({riwayah})')
    for spot in spots:
        for w, i in spot:
            j = i + 1; marks[w].add(i)
            while j < len(words[w]) and not is_letter(words[w][j]): marks[w].add(j); j += 1
        answers.append(sorted({w for w, _ in spot}))
    return {'ayahs': [list(p) for p in ayahs], 'answers': answers, **draw(riwayah, words, marks)}

out = {'version': 1, 'examples': {}, 'finds': {}}
for name, (reference, wanted, spec, *only) in SOURCE['words'].items():
    out['examples'][name] = {r: words_of(name, reference, wanted, spec, r) for r in MUSHAF if not only or r == only[0]}
for name, (reference, spec, *only) in SOURCE['ayahs'].items():
    out['finds'][name] = {r: ayah_of(name, reference, spec, r) for r in MUSHAF if not only or r == only[0]}
used = {p[0] for by in [*out['examples'].values(), *out['finds'].values()] for v in by.values() for p in v['ayahs']}
# The source writes these two with a hamza they do not have (a hamza of joining).
JOINED = {'سورة الإنفطار': 'سورة الانفطار', 'سورة الإنشقاق': 'سورة الانشقاق'}
out['names'] = {str(s['id']): JOINED.get(s['name'], s['name']) for s in json.loads((ROOT / 'assets/quran/mushaf-2.json').read_text('utf-8'))['surahs'] if s['id'] in used}
out['fonts'] = {r: {'upem': d.upem, 'glyphs': {str(g): o for g, o in sorted(d.glyphs.items()) if o}} for r, d in DRAW.items()}
path = ROOT / 'assets/tajweed/lessons-v1.json'
path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf-8')
if '-v' in sys.argv:
    for kind in ('examples', 'finds'):
        for name, by in out[kind].items(): print(name, {r: (v['ayahs'], ' '.join(w['text'] for w in v[r]), v.get('answers')) for r, v in by.items()})
print(path.stat().st_size // 1024, 'KB', len(out['examples']), 'examples')
