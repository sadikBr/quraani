import json
a=json.load(open('/tmp/craft/out/shamsa.json'))
f=lambda k:'{ sheet: ['+', '.join(map(str,a[k]['sheet']))+'], parts: ['+', '.join('['+', '.join(f'{v:g}' for v in p)+']' for p in a[k]['parts'])+'] }'
s="/** Where the gold of each part lies: on its medallion (x, y, width, height) and on its sheet (x, y), in the medallion's units. Written by `gilding/source/ex_sh.py` in the `design-library` branch. */\nexport interface MedallionSheet { sheet: readonly [number, number]; parts: readonly (readonly [number, number, number, number, number, number])[] }\nexport const medallionParts: { large: Record<7 | 13 | 15 | 20 | 23 | 30, MedallionSheet>; small: Record<7 | 10, MedallionSheet> } = {\n  large: {\n"
s+=''.join(f"    {n}: {f(f'sh{n}')},\n" for n in (7,13,15,20,23,30))+"  },\n  small: {\n"+''.join(f"    {n}: {f(f'sm{n}')},\n" for n in (7,10))+"  },\n};\n"
open('/home/claude/quraani/src/components/gilding/medallion-parts.ts','w').write(s)
