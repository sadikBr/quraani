"""the design's own set of finishing tools, 24 x 24, one stroke"""
I = dict(
 today='<path d="M12 6.6C9.700 5 6.700 4.500 3 4.500v13.200c3.700 0 6.700.5 9 2.100 2.300-1.600 5.300-2.100 9-2.100V4.500c-3.700 0-6.700.5-9 2.100Z"/><path d="M12 6.600v13.200"/>',
 pray='<path d="M2.500 18.500h19"/><path d="M6.500 18.500a5.500 5.500 0 0 1 11 0"/><path d="M12 9.300V5.500M5.900 11.900 3.300 9.300M18.100 11.900l2.600-2.600"/>',
 goals='<path d="M12 2.800 21.200 12 12 21.200 2.800 12Z"/><path d="M12 8.200 15.800 12 12 15.800 8.200 12Z"/>',
 dhikr='<circle cx="12" cy="4.600" r="1.700"/><circle cx="17.200" cy="6.700" r="1.700"/><circle cx="19.200" cy="11.700" r="1.700"/><circle cx="6.800" cy="6.700" r="1.700"/><circle cx="4.800" cy="11.700" r="1.700"/><circle cx="7.200" cy="16.500" r="1.700"/><circle cx="16.800" cy="16.500" r="1.700"/><path d="M12 17.500v4.500M10 20l2-2.500 2 2.500"/>',
 recite='<path d="M12 3a3 3 0 0 0-3 3v5.500a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.200"/>',
 circle='<circle cx="12" cy="12" r="2.100"/><path d="M8.700 4a8.700 8.700 0 0 1 6.600 0M19.300 7.300a8.700 8.700 0 0 1 1.200 6.400M17.300 18.900a8.700 8.700 0 0 1-10.600 0M3.500 13.700a8.700 8.700 0 0 1 1.200-6.400"/>',
 back='<path d="M9 5l7 7-7 7"/>', go='<path d="M15 5l-7 7 7 7"/>', check='<path d="M5 12.500l4.500 4.500L19 7"/>', plus='<path d="M12 5v14M5 12h14"/>', play='<path d="M8.500 5v14l10.500-7Z"/>',
 user='<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4.300 3.700-6.500 7.500-6.500s6.700 2.200 7.500 6.500"/>', drop='<path d="M12 3.500c3 4 5.500 6.700 5.500 10a5.500 5.500 0 0 1-11 0c0-3.300 2.500-6 5.500-10Z"/>')
def svg(n, size=24, w=1.8, style=''):
    import re; d = re.sub(r'<(\w+)([^>]*)/>', r'<\1\2></\1>', I[n])
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="flex: none; {style}">{d}</svg>'
if __name__ == '__main__':
    import os; from playwright.sync_api import sync_playwright
    os.makedirs('/tmp/craft/glyph', exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport=dict(width=480, height=480))
        for n in I: g.set_content(f'<body style="margin:0;background:#000;color:#fff">{svg(n, 480, 1.75)}</body>'); g.screenshot(path=f'/tmp/craft/glyph/i_{n}.png')
        b.close()
