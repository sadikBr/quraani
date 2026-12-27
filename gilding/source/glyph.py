"""text -> alpha mask, set by Chrome so that joining is always right"""
import sys, os, hashlib
from playwright.sync_api import sync_playwright
def text_mask(items):
    """items: list of (name, text, css font, px size)"""
    todo = [i for i in items if not os.path.exists(f'/tmp/craft/glyph/{i[0]}.png')]
    if not todo: return
    os.makedirs('/tmp/craft/glyph', exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); pg = b.new_page(viewport=dict(width=2600, height=1400))
        for n, t, f, s in todo:
            h = f'''<html dir="rtl"><style>@font-face{{font-family:surah;src:url(file:///home/claude/masters/shared/surah_name.ttf)}}body{{margin:0;background:#000}}span{{display:inline-block;padding:80px;color:#fff;font:{f.replace("SIZE", str(s) + "px")};line-height:1.6;white-space:nowrap}}</style><span id="a">{t}</span></html>'''
            p = f'/tmp/craft/glyph/{n}.html'; open(p, 'w').write(h); pg.goto('file://' + p); pg.wait_for_timeout(400); pg.locator('#a').screenshot(path=f'/tmp/craft/glyph/{n}.png')
        b.close()
if __name__ == '__main__':
    text_mask([('kahf', '١٨', 'SIZE surah', 500), ('naba', '٧٨', 'SIZE surah', 500), ('mulk', '٦٧', 'SIZE surah', 500)])
