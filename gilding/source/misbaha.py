"""misbaha.py out.npz [k] [spp]: the misbaha as an object: 33 polished stones on a silk cord, gold spacers, imam and cap, and a silk tassel, lit as the other pieces. In the units of `misbaha-screen.tsx` (290 x 446, all 4 lower)."""
import bpy, sys, math, os, numpy as np, OpenEXR, random
out, K, SPP = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); ONE = len(sys.argv) > 4 and sys.argv[4]
W, H = 290, 446; CX, CY, A, B = W / 2, 168, 160, 148; BEADS = 33
P = np.array([(CX + A * math.sin(u) * math.sin(u / 2), CY + B * math.cos(u)) for u in np.linspace(0, 2 * math.pi, 721)]); seg = np.hypot(*np.diff(P, axis=0).T); L = np.r_[0, np.cumsum(seg)]; total = L[-1]
def at(d): i = max(1, int(np.searchsorted(L, d))); k = (d - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); q = P[i - 1] + (P[i] - P[i - 1]) * k; t = P[i] - P[i - 1]; return q, math.atan2(t[1], t[0])
gap, sp = 30, .5; step = (total - gap) / (BEADS - 1 + 2 * sp); beads = []; spacers = []; d = gap / 2
for i in range(BEADS):
    beads.append(at(d))
    if i in (10, 21): spacers.append(at(d + step * (1 + sp) / 2)); d += step * sp
    d += step
R = step * .475; TIP = CY + B; X = lambda x: x - W / 2; Y = lambda y: H / 2 - y - 4
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; vl = sc.view_layers[0]; v = vl.aovs.add(); v.name = 'M1'; v.type = 'COLOR'
def mat(name, mask, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    for a, x in k.items(): b.inputs[a.replace('_', ' ')].default_value = x
    o = n.nodes.new('ShaderNodeOutputAOV'); o.aov_name = 'M1'; o.inputs['Color'].default_value = (*mask, 1); return m
GOLD = mat('gold', (1, 0, 0), Metallic=1., Roughness=.24, Base_Color=(.8, .8, .8, 1)); STONE = mat('stone', (0, 1, 0), Roughness=.16, Base_Color=(.2, .2, .2, 1), Coat_Weight=1., Coat_Roughness=.05, Specular_IOR_Level=.6, Subsurface_Weight=.25, Subsurface_Scale=6.)
SILK = mat('silk', (0, 0, 1), Roughness=.42, Base_Color=(.34, .34, .34, 1), Sheen_Weight=.6, Specular_IOR_Level=.5)
def sphere(x, y, z, sx, sy, sz, m, rot=0.):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1, location=(X(x), Y(y), z)); o = bpy.context.object; o.scale = (sx, sy, sz); o.rotation_euler = (0, 0, rot); bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def lathe(cx, prof, m, z):                      # prof: (y down the page, radius); the axis lies along the page
    n = 72; vs = []; fs = []
    for y, r in prof: vs += [(X(cx) + r * math.cos(a), Y(y), z + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    for i in range(len(prof) - 1): fs += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(fs)); return o
def cord(pts, r, m, taper=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, q in enumerate(pts): s.points[i].co = (X(q[0]), Y(q[1]), q[2], 1); s.points[i].radius = 1 if taper is None else taper[i]
    o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(m)
if ONE:
    sphere(W / 2, H / 2, R, R, R, R, GOLD if ONE == 'gold' else STONE); W0 = H0 = 4 * R
else:
    W0, H0 = W, H; cord([(*q, R) for q in P[::4]], 1.25, SILK)
    for q, a in beads: sphere(*q, R, R, R, R, STONE)
    for q, a in spacers: sphere(*q, R, 2.9, R * .74, R * .74, GOLD, -a); 
    smooth = lambda pts, n=60: (lambda t, p: [(np.interp(x, t, p[:, 0]), max(.05, np.interp(x, t, p[:, 1]))) for x in np.linspace(0, 1, n)])(np.linspace(0, 1, len(pts)), np.array(pts, float))
    from scipy.interpolate import PchipInterpolator as PC
    def prof(pts, n=90): p = np.array(pts, float); f = PC(p[:, 0], p[:, 1]); return [(y, max(.05, float(f(y)))) for y in np.linspace(p[0, 0], p[-1, 0], n)]
    T = TIP - 4; lathe(CX, prof([(T, .1), (T + .6, 3.4), (T + 3, 5.4), (T + 5, 4.2), (T + 6.5, 4.6), (T + 9, 8.), (T + 16, 10.4), (T + 25, 9.2), (T + 33, 5.6), (T + 37, 4.), (T + 38.5, 5.6), (T + 40.5, 5.6), (T + 42, 3.6), (T + 43, .1)]), GOLD, 11)
    sphere(CX, T + 48, 10, 6.2, 5.8, 6.2, GOLD); K0 = T + 53
    lathe(CX, prof([(K0 - .5, .1), (K0, 5.), (K0 + 1.5, 6.6), (K0 + 3, 6.2), (K0 + 4.2, 6.8), (K0 + 5.4, 6.2), (K0 + 6.6, 6.8), (K0 + 7.8, 6.2), (K0 + 9, 6.6), (K0 + 10, 5.6), (K0 + 10.4, .1)]), GOLD, 9)
    random.seed(4)
    for i in range(210):
        a = random.uniform(0, 2 * math.pi); q = math.sqrt(random.random()); r0, r1 = 5.2 * q, 15.5 * q; x0, z0 = r0 * math.cos(a), r0 * math.sin(a); x1, z1 = r1 * math.cos(a), r1 * .7 * math.sin(a); w = random.uniform(-1.6, 1.6); ph = random.uniform(0, 6.28); ln = 62 + random.uniform(-3.5, 1.2) - 3 * q * abs(math.cos(a)); n = 16
        cord([(CX + x0 + (x1 - x0) * (t := j / (n - 1)) ** .8 + w * math.sin(ph + t * 4.2) * t, K0 + 8 + ln * t, 9 + z0 + (z1 - z0) * t + .8 * math.cos(ph + t * 3) * t) for j in range(n)], .62, SILK)
EH, EW = 512, 1024; vv, uu = np.mgrid[0:EH, 0:EW]; el = (vv + .5) / EH * np.pi - np.pi / 2; ang = (0.5 - (uu + .5) / EW) * 2 * np.pi; dr = np.stack([np.cos(el) * np.cos(ang), np.cos(el) * np.sin(ang), np.sin(el)], -1)
def box(c, hw, hh, soft):
    c = np.array(c, float); c /= np.linalg.norm(c); up = np.array([0, 0, 1.]); r = np.cross(up, c); r /= np.linalg.norm(r); t = np.cross(c, r); w = dr @ c; XX = (dr @ r) / np.maximum(w, 1e-3); YY = (dr @ t) / np.maximum(w, 1e-3); f = lambda a, h: 1 / (1 + np.exp((np.abs(a) - h) / soft)); return np.where(w > 0, f(XX, hw) * f(YY, hh), 0)
E = 24 * box((-.55, .6, .75), .30, .24, .02) + 5 * box((.95, -.35, .35), .5, .07, .02) + 1.1 * np.clip(dr[..., 2], 0, 1) ** 1.5 * np.clip(.42 + 1.5 * (-dr[..., 0] * .6 + dr[..., 1] * .75), .05, 2.2) + .12
wi = bpy.data.images.new('e', EW, EH, float_buffer=True); pe = np.ones((EH, EW, 4), np.float32); pe[..., :3] = E[..., None]; wi.pixels.foreach_set(pe.ravel()); wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; et = wo.node_tree.nodes.new('ShaderNodeTexEnvironment'); et.image = wi; wo.node_tree.links.new(et.outputs[0], wo.node_tree.nodes['Background'].inputs[0])
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = max(W0, H0); co.location = (0, 0, 900); cam.clip_end = 3000
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = round(W0 * K); r.resolution_y = round(H0 * K); r.film_transparent = True; c = sc.cycles; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; r.threads_mode = 'FIXED'; r.threads = 2
sc.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; ex = out + '.exr'; r.filepath = ex; bpy.ops.render.render(write_still=True)
ch = OpenEXR.File(ex).channels(); names = list(ch.keys())
def get(k, cs='RGB'):
    for n in names:
        if k in n and ch[n].pixels.ndim == 3: p = ch[n].pixels.astype(np.float32); return p
    return np.stack([next(ch[n].pixels for n in names if k in n and n.endswith('.' + c_)) for c_ in cs], -1).astype(np.float32)
C = get('Combined', 'RGBA'); np.savez(out, L=C[..., 1], a=C[..., 3] if C.shape[-1] > 3 else (C[..., 1] > 0), m=get('M1')[..., :3]); os.remove(ex); print('OK', C.shape, 'R', R)
