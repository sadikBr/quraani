"""The real structure of the mushaf (Warsh, the user's riwayah), taken from the app's own copy."""
import json, sys, re, unicodedata
d = json.load(open('/home/claude/quraani/assets/quran/mushaf-4.json'))
rows = []
for s in d['surahs']:
    for a in s['ayahs']:
        letters = sum(1 for c in a[3] if unicodedata.category(c) in ('Lo', 'Lm'))
        rows.append([s['id'], a[1], a[2], a[5], a[6], letters])
json.dump(dict(rows=rows, names=[s['name'] for s in d['surahs']]), open(sys.argv[1], 'w'), ensure_ascii=False)
print(len(rows), rows[:3], rows[-3:])
from collections import Counter
c = Counter(r[0] for r in rows); print([c[i] for i in range(1, 115)])
print('letters', sum(r[5] for r in rows))
print('page of kahf 10', [r for r in rows if r[0] == 18 and r[1] in (1, 10, 11)], 'page 583', [r for r in rows if r[2] == 583][0], [r for r in rows if r[2] == 583][-1])
print('page 604', [r[:3] for r in rows if r[2]==604])
