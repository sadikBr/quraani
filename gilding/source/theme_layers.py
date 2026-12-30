"""The card of a theme the user makes: the same card as the app's own themes have (`theme_cards.py`), in layers that the app tints with its colours: the leather, what shades and lights it, the surah's name, the clasp, and over them what is laid in metal. Put `theme-layers-bake.source.tsx` in the app as `src/app/bake.tsx`, with the half gilded cover as in `bake_cards.sh`, export the web app, serve it, and run this. Writes `assets/gilding/card-*.webp`."""
import sys, os, io; os.environ['SC'] = '4'; sys.path.insert(0, '/tmp')
from PIL import Image, ImageChops
from theme_cards import D, ROUND, round_
W = 440; sizes = {}
def clear(im, clasp):
    """the cover's gold comes only as far as the middle: what of it lies under the clasp is covered by the clasp's own other half"""
    h = W // 2 + 2; left = im.crop((0, 0, W, im.height)).transpose(Image.FLIP_LEFT_RIGHT); half = Image.new('L', im.size, 0); half.paste(clasp.crop((h - 6, 0, W, im.height)).point(lambda a: 255 if a > 200 else 0), (h - 6, 0)); out = im.copy(); out.paste(left, (0, 0), half)
    # and the few points of it left of the middle, by the column beside them
    m = W // 2 - 14; col = im.crop((m, 0, m + 1, im.height)).resize((30, im.height)); out.paste(col, (m, 0), half.crop((h - 1, 0, h, im.height)).resize((30, im.height))); return out
def layers():
    from shot import run
    def f(pg, go):
        pg.set_viewport_size(dict(width=1300, height=900)); go('/bake', None, 9000)
        pg.add_style_tag(content='*{background-color:transparent!important}')
        for n in ('skin', 'shade', 'light', 'name', 'clasp', 'gold', 'silver', 'copper'):
            im = Image.open(io.BytesIO(pg.locator('#layer-' + n).screenshot(omit_background=True))).convert('RGBA'); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
            im.putalpha(ImageChops.multiply(im.getchannel('A'), round_(im, W * ROUND))); tint = n in ('skin', 'shade', 'light', 'name', 'clasp')
            if n in ('gold', 'silver', 'copper'): im = clear(im, clasp)
            if n == 'clasp': clasp = im.getchannel('A')
            im.save(f'{D}card-{n}.webp', quality=50 if tint else 80, alpha_quality=50 if n in ('shade', 'light') else 80, method=6); sizes[n] = os.path.getsize(f'{D}card-{n}.webp')
            im.save(f'/tmp/shots/card-{n}.png')
    run(f); print(sizes, sum(sizes.values()) // 1024, 'KB')
if __name__ == '__main__': layers()
