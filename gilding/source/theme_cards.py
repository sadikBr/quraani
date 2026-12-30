"""The pictures of the themes in the settings: each theme's card as `theme-card.source.tsx` draws it, in each metal, its corners cut round, so that a card is one picture and not a dozen. Run after a theme's colours change: put `theme-card.source.tsx` back in the app's `components/reading/theme-card.tsx`, with a route `src/app/bake.tsx` that lays all the cards out (ids `<theme>-<metal>`), export the web app, and serve it. Writes `assets/gilding/theme-*.webp` and `components/gilding/theme-pictures.ts`; and the round of leather the metals are shown on."""
import sys, os, io; os.environ['SC'] = '3'; sys.path.insert(0, '/tmp')
from PIL import Image, ImageDraw
R = '/home/claude/quraani/'; D = R + 'assets/gilding/'; W, ROUND = 380, 12.8 / 172; made = []
def round_(im, r, s=4): m = Image.new('L', (im.width * s, im.height * s)); ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), r * s, fill=255); return m.resize(im.size, Image.LANCZOS)
def cards():
    from shot import run
    def f(pg, go):
        pg.set_viewport_size(dict(width=1300, height=1400)); go('/bake', None, 9000)
        for n in pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id).filter(x=>/-(gold|silver|copper)$/.test(x))"):
            e = pg.locator('#' + n); e.scroll_into_view_if_needed(); im = Image.open(io.BytesIO(e.screenshot())).convert('RGB'); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS); im.putalpha(round_(im, W * ROUND)); im.save(f'{D}theme-{n}.webp', quality=78, alpha_quality=80, method=6); made.append(n)
    run(f)
    ids = list(dict.fromkeys(n.rsplit('-', 1)[0] for n in made)); q = lambda i, m: f"{m}: require('@/assets/gilding/theme-{i}-{m}.webp')"
    open(R + 'src/components/gilding/theme-pictures.ts', 'w').write("import type { ImageProps } from 'expo-image';\nimport type { Metal } from '@/features/quran-reader/gilding';\nimport type { ReaderThemeId } from '@/features/quran-reader/theme';\n\n/** Each theme as «اليوم» looks in it, small, in each metal: one picture, its corners cut round. Written by `gilding/source/theme_cards.py` in the `design-library` branch, to be run again when a theme's colours change. */\nexport const themePictures: Record<ReaderThemeId, Record<Metal, ImageProps['source']>> = {\n" + ''.join(f"  {i}: {{ {', '.join(q(i, m) for m in ('gold', 'silver', 'copper'))} }},\n" for i in ids) + '};\n'); print(len(made), 'cards', sum(os.path.getsize(f'{D}theme-{n}.webp') for n in made) // 1024, 'KB')
def disc(n=216):
    """a round of leather, for what is shown on it small"""
    for part in ('shade', 'light'):
        a = Image.open(f'{D}leather-{part}.webp').convert('RGBA').getchannel('A').crop((200, 200, 200 + 300, 200 + 300)).resize((n, n), Image.LANCZOS); m = round_(a, n / 2); im = Image.new('RGBA', (n, n)); im.putalpha(Image.composite(a, Image.new('L', (n, n)), m)); im.save(f'{D}disc-{part}.webp', quality=60, alpha_quality=80, method=6)
if __name__ == '__main__': cards(); disc()
