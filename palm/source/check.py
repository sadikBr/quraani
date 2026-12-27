"""Last check of the files: closed elements, quoted attributes, assets present and light, no leftovers."""
import glob, re, os
from html.parser import HTMLParser
VOID = {'img', 'meta', 'link', 'br', 'input', 'hr'}; D = os.path.dirname(os.path.abspath(__file__)) + '/..'; used = set()
class P(HTMLParser):
    def __init__(s): super().__init__(); s.st = []; s.bad = []
    def handle_starttag(s, t, a):
        if t not in VOID: s.st.append(t)
        for k, v in a:
            if v is None and k != 'data-dc-script': s.bad.append((t, k))
    def handle_endtag(s, t):
        if t in VOID: return
        if not s.st or s.st.pop() != t: s.bad.append(('close', t))
for f in sorted(glob.glob(D + '/*.dc.html')):
    h = open(f).read(); p = P(); p.feed(h); u = set(re.findall(r'asset:([\w.-]+)', h)); used |= u
    print(os.path.basename(f), 'open', p.st, 'bad', p.bad, '{{' in h, 'iframe' in h, re.findall(r'style="[^"]*asset:', h), [x for x in u if not os.path.exists(D + '/assets/' + x) and not os.path.exists(D + '/../shared/' + x)])
    print('   sizes', sorted({float(x) for x in re.findall(r'font-size: ([\d.]+)px', h)}))
a = {x: os.path.getsize(D + '/assets/' + x) for x in os.listdir(D + '/assets')}; print('unused', sorted(set(a) - used)); print('largest', sorted(a.items(), key=lambda x: -x[1])[:4], 'total MB', sum(a.values()) / 1e6)
