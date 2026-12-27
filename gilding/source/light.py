"""lights the slabs of a page and joins them"""
import sys, subprocess, json, os, numpy as np
for name in sys.argv[1:]:
    n = int(open(f'out/{name}.todo').read()); parts = []
    for i in range(n):
        inp = f'out/{name}.{i}.in.npz'; meta = json.loads(str(np.load(inp)['meta'])); r = subprocess.run(['env/bin/python', 'stage.py', inp, f'out/{name}.{i}.npz'], capture_output=True, text=True)
        ok = [l for l in r.stdout.splitlines() if 'STAGE' in l]; print(name, i, (ok or [r.returncode, r.stdout[-300:], r.stderr[-600:]])[:3], flush=True); parts.append((meta, dict(np.load(f'out/{name}.{i}.npz'))))
    k = parts[0][0]['out']; H = round(parts[0][0]['H0'] * k); W = parts[0][1]['L'].shape[1]; acc = {q: np.zeros((H, W) + parts[0][1][q].shape[2:], np.float32) for q in ('L', 'm1', 'm2')}; ws = np.zeros((H, 1), np.float32)
    for m, p in parts:
        a, b = (round(v * k) for v in m['span']); h = min(p['L'].shape[0], H - a); w = np.ones(h, np.float32); f = int(12 * k)
        if a > 0: w[:f] = (np.arange(f) + .5) / f
        if b < H: w[h - f:] = np.minimum(w[h - f:], ((np.arange(f) + .5) / f)[::-1])
        for q in acc: acc[q][a:a + h] += p[q][:h] * w.reshape((h,) + (1,) * (p[q].ndim - 1))
        ws[a:a + h, 0] += w
    np.savez(f'out/{name}.npz', **{q: v / ws.reshape((H,) + (1,) * (v.ndim - 1)) for q, v in acc.items()})
    for i in range(n): os.remove(f'out/{name}.{i}.npz'); os.remove(f'out/{name}.{i}.in.npz')
