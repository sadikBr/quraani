"""Opens the app from cold many times on an emulator, and tells how often it closes by itself and where."""
import re, subprocess, time
P = 'com.bsadik.quraani'
def adb(*a): return subprocess.run(['adb', *a], capture_output=True, text=True).stdout
adb('install', '-r', 'app.apk')
gone = 0
for i in range(24):
    fresh = i % 3 == 0
    if fresh: adb('shell', 'pm', 'clear', P)
    adb('shell', 'am', 'force-stop', P); adb('logcat', '-c')
    link = ['quranmobile://hearing?surah=93', 'quranmobile://home', 'quranmobile:///'][i % 2 + (i % 5 == 4)]
    adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', link, P)
    time.sleep(9)
    if adb('shell', 'pidof', P).strip(): print(i, link, 'fresh' if fresh else '', 'ok'); continue
    gone += 1; print(i, link, 'fresh' if fresh else '', 'GONE')
    if gone <= 4: print('\n'.join(l[31:] for l in adb('logcat', '-d').split('\n') if ' F DEBUG' in l or ' F libc' in l or 'E AndroidRuntime' in l)[:5000])
print('CLOSED', gone, 'of 24')
adb('shell', 'pm', 'clear', P)
