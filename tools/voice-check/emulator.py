"""Drives the app on an emulator through «التسميع بالصوت» (see .github/workflows/voice-emulator.yml)."""
import re, subprocess, sys, time
P = 'com.bsadik.quraani'
def adb(*a, check=True): return subprocess.run(['adb', *a], capture_output=True, text=True, check=check).stdout
def screen():
    for _ in range(4):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml', check=False)
        xml = adb('shell', 'cat', '/sdcard/ui.xml', check=False)
        if '<node' in xml: return xml
        time.sleep(1)
    return ''
def find(xml, *names):
    for node in re.findall(r'<node [^>]*>', xml):
        said = ' '.join(re.findall(r'(?:text|content-desc)="([^"]*)"', node))
        if any(n in said for n in names):
            x0, y0, x1, y1 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
            return (x0 + x1) // 2, (y0 + y1) // 2, said
def alive():
    if not adb('shell', 'pidof', P, check=False).strip(): fail('the app is gone')
def fail(why):
    print('FAILED:', why); log(); print(re.sub(r'\s+', ' ', ' | '.join(re.findall(r'(?:text|content-desc)="([^"]+)"', screen())))[:1500]); sys.exit(1)
def log(): open('logcat.txt', 'w').write(adb('logcat', '-d', check=False))
def wait(*names, seconds=60, tap=True):
    end = time.time() + seconds
    while time.time() < end:
        alive(); at = find(screen(), *names)
        if at:
            print('found', at[2][:80])
            if tap: adb('shell', 'input', 'tap', str(at[0]), str(at[1]))
            return at
        time.sleep(1.5)
    fail(f'not found: {names}')
adb('install', '-r', 'app.apk')
for scale in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'): adb('shell', 'settings', 'put', 'global', scale, '0')
adb('shell', 'cmd', 'appops', 'get', P, check=False)
adb('logcat', '-c')
adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'quranmobile://hearing?surah=93', P)
wait('تفعيل', seconds=90)
wait('ابدأ القراءة', seconds=180)
wait('While using', 'Only this time', 'WHILE', seconds=30)
wait('أستمع إليك', 'لا أسمعك', seconds=60, tap=False)
time.sleep(12)  # Long enough for the silence to be read a few times.
wait('أنهيت')
wait('لم نسمع تلاوة', seconds=30, tap=False)
# The same surah recited by العيون الكوشي, heard in place of the microphone.
adb('root'); time.sleep(4)
folder = f'/data/data/{P}/files/hearing-model-1'
adb('push', 'rehearsal.pcm', f'{folder}/rehearsal.pcm'); adb('shell', 'chmod', '666', f'{folder}/rehearsal.pcm')
print('AUDIO', adb('shell', 'ls', '-l', folder))
wait('إعادة القراءة')
wait('أستمع إليك', 'لا أسمعك', seconds=60, tap=False)
for i in range(5):
    time.sleep(14); alive(); print('SEEN', i, ' | '.join(dict.fromkeys(re.findall(r'(?:text|content-desc)="([^"]+)"', screen())))[:700])
wait('أنهيت'); time.sleep(8); alive()
if find(screen(), 'لم نسمع'): fail('the recitation was not heard')
print('HEARD:', ' | '.join(dict.fromkeys(re.findall(r'(?:text|content-desc)="([^"]+)"', screen())))[:1800])
wait('آيات أخرى', seconds=8) if find(screen(), 'آيات أخرى') else [adb('shell', 'input', 'swipe', '500', '1800', '500', '300', '200') for _ in range(14)] and wait('آيات أخرى')
wait('إيقاف التسميع بالصوت')
wait('تفعيل', seconds=20, tap=False)
adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'quranmobile://memorization-map', P); time.sleep(6); alive()
log(); print('OK')
