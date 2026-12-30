"""The cover as it is shown small, in the pictures of the themes: gilded half way in one picture, so a page of them stays light. Run after `export.py cover`, and `metals.py` after it."""
import re, numpy as np; from PIL import Image
R = '/home/claude/quraani/'; D = R + 'assets/gilding/'
def main(share=.49, width=600):
    s = open(R + 'src/components/gilding/cover-slices.ts').read(); rows = re.findall(r"gilding/([\w-]+\.webp)'\), x: ([\d.]+), y: ([\d.]+), w: ([\d.]+), h: ([\d.]+)", s); k = 2
    out = Image.new('RGBA', (390 * k, 424 * k))
    for n, *b in rows[:round(share * len(rows))]:
        x, y, w, h = [round(float(v) * k) for v in b]; layer = Image.new('RGBA', out.size); layer.paste(Image.open(D + n).convert('RGBA').resize((w, h), Image.LANCZOS), (x, y)); out = Image.alpha_composite(out, layer)
    out = out.resize((width, round(width * 424 / 390)), Image.LANCZOS); out.save(D + 'cover-half-gold.webp', quality=80, alpha_quality=80, method=6, exact=True); print(out.size)
if __name__ == '__main__': main()
