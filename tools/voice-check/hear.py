"""
Runs the recitation model over reciters of a riwayah (RIWAYAH, Warsh unless hafs; for Warsh, ones it was not trained on), cutting the audio at pauses the
way the app does (modules/hearing), and writes what it heard. Run by .github/workflows/voice-check.yml.
"""
import json, os, subprocess, sys, time, urllib.request
import numpy as np, sherpa_onnx
RATE = 16000; FRAME = 1600
SURAHS = [1, 36, 55, 67, 78, 81, 87, 93, 97, 99, 103, 108, 112, 113, 114]
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120).read()
def pcm(url):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', url, '-t', '600', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
class Cutter:
    """Cuts at pauses: the last half second quiet beside the voice; or, past 18 s, at the quietest moment."""
    def __init__(s, quiet=5, least=15, most=180): s.level = []; s.seg = []; s.rms = []; s.quiet = quiet; s.least = least; s.most = most
    def push(s, frame):
        r = float(np.sqrt(np.mean(frame ** 2))); s.seg.append(frame); s.rms.append(r); s.level.append(r); s.level = s.level[-150:]
        low, high = np.percentile(s.level, 10), np.percentile(s.level, 90); quiet = low + 0.15 * (high - low)
        cut = None
        if len(s.seg) >= s.least and high > 2.5 * low and all(x < quiet for x in s.rms[-s.quiet:]) and max(s.rms) > quiet: cut = len(s.seg) - s.quiet // 2
        elif len(s.seg) >= s.most: cut = len(s.seg) - 60 + int(np.argmin(np.convolve(s.rms[-60:], np.ones(2), 'same')))
        if cut is None: return None
        out = np.concatenate(s.seg[:cut]); s.seg = s.seg[cut:]; s.rms = s.rms[cut:]; return out
    def rest(s): return np.concatenate(s.seg) if s.seg else None
rec = sherpa_onnx.OfflineRecognizer.from_zipformer_ctc(model='model.int8.onnx', tokens='tokens.txt', num_threads=2)
def text(x):
    st = rec.create_stream(); st.accept_waveform(RATE, x); rec.decode_stream(st); return st.result.text
def heard(x, how):
    c = Cutter(*how); parts = []
    for i in range(0, len(x) - FRAME, FRAME):
        out = c.push(x[i:i + FRAME])
        if out is not None: parts.append(text(out))
    r = c.rest()
    if r is not None and len(r) > RATE // 2: parts.append(text(r))
    return parts
data = json.loads(get('https://mp3quran.net/api/v3/reciters?language=ar'))['reciters']
HAFS = os.environ.get('RIWAYAH') == 'hafs'
of = [(r['name'], m) for r in data for m in r['moshaf'] if ('حفص' if HAFS else 'ورش') in m['name'] and 'مجود' not in m['name']]
seen = ('عبد الباسط', 'عبدالباسط', 'ياسين', 'الدوسري')
chosen = [(n, m) for n, m in of if m['surah_total'] >= 60 and not any(s in n for s in seen)]
# Of the many of Hafs, some spread over the list.
chosen = chosen[::max(1, len(chosen) // 7)][:7] if HAFS else chosen[:7]
print('CHOSEN', [(n, m['name']) for n, m in chosen])
out = []
for name, m in chosen:
    have = set(m['surah_list'].split(','))
    for s in SURAHS:
        if str(s) not in have: continue
        try: x = pcm(f"{m['server']}{s:03d}.mp3")
        except Exception as e: print('skip', name, s, e); continue
        for kind, how in (('clean', (5, 15, 180)), ('short', (3, 25, 150)), ('long', (7, 30, 280)), ('phone', (5, 15, 180)), ('high', (5, 15, 180))):
            y = x
            if kind in ('phone', 'high', 'long') and s in (36, 55): continue
            if HAFS and kind in ('short', 'long'): continue
            if kind == 'high':  # a third higher, as a child's or a woman's voice (and as much faster)
                y = np.interp(np.arange(0, len(x) - 1, 1.3), np.arange(len(x)), x).astype(np.float32)
            if kind == 'phone':  # a room, a small microphone, and noise 15 dB under the voice
                rng = np.random.default_rng(s); ir = rng.normal(size=4000) * np.exp(-np.arange(4000) / 700); ir[0] = 6
                from numpy.fft import rfft, irfft
                n = len(x) + 4000; y = irfft(rfft(x, n) * rfft(ir / 6, n), n)[:len(x)]; y = y + rng.normal(size=len(y)) * np.sqrt(np.mean(y ** 2)) * 10 ** (-15 / 20); y = (y / np.abs(y).max() * 0.5).astype(np.float32)
            t = time.time(); parts = heard(y, how)
            out.append(dict(reciter=name, moshaf=m['name'], surah=s, kind=kind, seconds=round(len(y) / RATE), took=round(time.time() - t, 1), cut=len(x) >= 599 * RATE, parts=parts))
json.dump(out, open('heard.json', 'w'), ensure_ascii=False)
import base64, gzip
packed = base64.b64encode(gzip.compress(open('heard.json', 'rb').read())).decode()
for i in range(0, len(packed), 4000): print('PACKED', packed[i:i + 4000])
