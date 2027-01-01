"""Writes src/features/prayers/morocco-communes.json: every Moroccan commune the app can place.

    python3 scripts/cities/build-communes.py <gazetteer.json>

The source is `packages/data/data/gazetteer.json` of https://github.com/swift0xdev/kharta: the names
and population of the 2024 census (HCP, CC BY 4.0), the centres and extents of OpenStreetMap
(ODbL 1.0, which the written file keeps). Communes that are already in cities.ts are left out; of
those only the extent is kept, by the city's id.
"""
import json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/features/prayers/morocco-communes.json'
# Cities whose commune is spelled otherwise in the census.
SAME = {'soukElArbaa': 'Souk El Arbaa', 'sidiIfni': 'Sidi Ifni', 'assa': 'Assa', 'nador': 'Nador', 'laayoune': 'Laâyoune', 'imzouren': 'Imzouren'}

def fold(s):
    return re.sub(r'[\u064b-\u065f\u0640 \-]', '', s).translate(str.maketrans('أإآٱىة', 'ااااية'.replace('ة', 'ه')))

def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.3 * math.cos(math.radians(a[0])))

def main(source):
    places = json.loads(Path(source).read_text(encoding='utf-8'))
    provinces = {p['code']: p['ar'] for p in places if p['level'] == 'province'}
    cities = {m[1]: (float(m[2]), float(m[3])) for m in re.finditer(r"(\w+): \['MA', ([\d.-]+), ([\d.-]+)\]", (ROOT / 'src/features/prayers/cities.ts').read_text(encoding='utf-8'))}
    names = dict(re.findall(r"(\w+): '([^']+)'", re.search(r'\n  cities: \{(.*?)\n  \},', (ROOT / 'src/i18n/locales/ar/prayers.ts').read_text(encoding='utf-8'), re.S)[1]))
    communes = []
    for p in places:
        if p['level'] != 'commune' or not p.get('centroid'):
            continue
        west, south, east, north = p['bbox']
        centre = (p['centroid'][1], p['centroid'][0])
        # Its extent: the middle of the box around it, and half the box's height and width, in degrees.
        extent = [round((south + north) / 2, 3), round((west + east) / 2, 3), round((north - south) / 2, 3), round((east - west) / 2, 3)]
        communes.append({**p, 'at': centre, 'extent': extent})
    extents, taken = {}, set()
    for city, at in cities.items():
        near = [c for c in communes if c['type'] == 'urban' and km(at, c['at']) < 15 and (fold(c['ar']) == fold(names[city]) or c['fr'] == SAME.get(city))]
        if near:
            best = min(near, key=lambda c: km(at, c['at']))
            extents[city] = best['extent']
            taken.add(best['code'])
        else:
            print('no commune for', city, names[city], [c['ar'] for c in sorted(communes, key=lambda c: km(at, c['at']))[:3]])
    rows = [[c['code'], re.sub(r'\s*[–-]\s*', '-', c['ar']), c['fr'], round(c['at'][0], 3), round(c['at'][1], 3), c['extent'], c['pop'] if c['type'] == 'urban' else 0]
            for c in sorted(communes, key=lambda c: (c['type'] != 'urban', -c['pop'])) if c['code'] not in taken]
    lines = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
    OUT.write_text('{"provinces":' + json.dumps(provinces, ensure_ascii=False, separators=(',', ':')) + ',\n"extents":' + json.dumps(extents, separators=(',', ':')) + ',\n"communes":[\n' + lines + '\n]}\n', encoding='utf-8')
    print(len(rows), 'communes,', len(extents), 'cities,', OUT.stat().st_size, 'bytes')

if __name__ == '__main__':
    main(sys.argv[1])
