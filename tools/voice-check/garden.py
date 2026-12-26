"""Checks on an emulator that the garden's flowers and petals stand where they are drawn: the native
right-to-left layout swaps `left` and `right`, which the web does not show."""
import base64, re, subprocess, sys, time
P = 'com.bsadik.quraani'
def adb(*a):
    try: return subprocess.run(['adb', *a], capture_output=True, text=True, timeout=90).stdout
    except subprocess.TimeoutExpired: print('SLOW', a[:4], flush=True); return ''
def places(pattern):
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
    found = {}
    for node in re.findall(r'<node [^>]*>', adb('shell', 'cat', '/sdcard/ui.xml')):
        said = re.search(r'content-desc="([^"]*)"', node).group(1); m = re.search(pattern, said)
        if m:
            x0, y0, x1, y1 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
            found[int(m.group(1))] = ((x0 + x1) // 2, (y0 + y1) // 2)
    return found
def until(pattern, count, swipe=False):
    for _ in range(25):
        at = places(pattern)
        if len(at) >= count: return at
        if swipe: adb('shell', 'input', 'swipe', '500', '1500', '500', '900', '400')
        time.sleep(2)
    picture('missing'); sys.exit(f'not found: {pattern} {at}')
def picture(name):
    png = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    jpg = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-vf', 'scale=480:-1', '-q:v', '6', '-f', 'mjpeg', '-'], input=png, capture_output=True).stdout
    print(f'PICTURE {name} {base64.b64encode(jpg).decode()}')
adb('install', '-r', 'app.apk')
for scale in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'): adb('shell', 'settings', 'put', 'global', scale, '0')
adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'quranmobile://memorization-map', P); time.sleep(10)
flowers = until(r'الجزء (\d+)', 7, swipe=True); picture('garden'); print('FLOWERS', flowers)
assert flowers[1][0] > flowers[2][0] > flowers[3][0], 'the first row does not run from the right'
assert flowers[4][0] < flowers[5][0] < flowers[6][0], 'the second row does not come back from the left'
adb('shell', 'input', 'tap', *map(str, flowers[1])); time.sleep(3)
petals = until(r'(?:ال)?صفحة (\d+)', 15); picture('petals'); print('PETALS', petals)
first, last = min(petals), max(petals)
assert petals[first + 3][0] < petals[first][0] < petals[last - 3][0], 'the pages do not go round to the left'
print('GARDEN OK')
