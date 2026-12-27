"""The palm: every surah a frond, every ayah a leaflet whose length follows the ayah's own length."""
import bpy, json, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = HERE + '/../work'
Q = json.load(open(WORK + '/quran.json')); ROWS = np.array(Q['rows'])
COUNT = np.bincount(ROWS[:, 0], minlength=115)
LET = {s: ROWS[ROWS[:, 0] == s][:, 5].astype(float) for s in range(1, 115)}
TOTAL = {s: LET[s].sum() for s in LET}
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

class Mesh:
    """Collects quads with per-face values, then becomes one Blender mesh."""
    def __init__(s): s.v, s.f, s.a, s.n = [], [], [], 0
    def add(s, verts, faces, **attr):
        s.v.append(verts.reshape(-1, 3)); s.f.append(faces + s.n); s.n += len(s.v[-1])
        k = len(faces); s.a.append({x: np.broadcast_to(np.asarray(y, np.float32), k) for x, y in attr.items()})
    def build(s, name, mats, keys=('lit', 'sid', 'pos', 'kind', 'tone', 'gone')):
        v = np.concatenate(s.v).astype(np.float32); f = np.concatenate(s.f).astype(np.int32)
        me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
        me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f))
        me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True)
        for k in keys:
            at = me.attributes.new(k, 'FLOAT', 'FACE'); at.data.foreach_set('value', np.concatenate([a.get(k, np.zeros(len(next(iter(a.values()))), np.float32)) for a in s.a]).astype(np.float32))
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
        for m in mats: me.materials.append(m)
        kind = np.concatenate([a['kind'] for a in s.a]); lit = np.concatenate([a['lit'] for a in s.a])
        me.polygons.foreach_set('material_index', np.where(kind == 2, 2, np.where(lit > .5, 1, 0)).astype(np.int32) if len(mats) > 1 else np.zeros(len(f), np.int32))
        print(name, len(v), 'verts', len(f), 'faces'); return ob

def smooth(v, w=.35):
    """Neighbouring ayahs pull on one another a little, so the edge of the frond flows without losing its truth."""
    p = np.pad(v, 1, mode='edge'); return (1 - w) * v + w * .5 * (p[:-2] + p[2:])

def frond(mesh, path, up, lens, L, lit, sid, *, width=.022, a0=68, a1=24, lift=26, droop=.35, fold=.55, stalk=.1, r0=.010, r1=.0025, m=7, grav=None, both=True, side0=1, twist=None, tone=None, env=None, jitter=0, sharp=.62, taper=.72, bud=False):
    """path: (k,3) points of the rachis, up: (k,3) upper side; lens: one length (0..1) for every leaflet from base to tip."""
    n = len(lens); K = len(path)
    seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; tot = seg[-1]; seg = seg / tot
    def at(t, arr): return np.stack([np.interp(t, seg, arr[:, i]) for i in range(3)], -1)
    T = nrm(np.gradient(path, axis=0)); U = nrm(up - (up * T).sum(1, keepdims=True) * T)
    rng = np.random.default_rng(int(sid * 7919) % 2**32)
    # leaflets: right, left, right… the last one closes the frond
    if both:
        rank = np.arange(n) // 2; side = np.where(np.arange(n) % 2 == 0, side0, -side0).astype(float); rows = (n + 1) // 2
        last = n - 1 if n % 2 else None
    else: rank = np.arange(n); side = np.full(n, float(side0)); rows = n; last = None
    t = stalk + (1 - stalk) * (rank + .5 * (np.arange(n) % 2) * (1 if both else 0) + .35) / max(rows, 1) ** 1.0
    t = np.minimum(t, .995)
    if last is not None: t[last] = 1.0; side[last] = 0
    if bud: t = stalk + (1 - stalk) * (rank + 1.) / rows                      # true pairs, face to face, the last at the very tip
    s = (t - stalk) / (1 - stalk)
    e = (.42 + .58 * np.sin(np.pi * np.clip(.22 + s * .62, 0, 1)) ** .8) * (1 - .45 * s ** 3) if env is None else env(s)
    ll = L * e * lens
    p0 = at(t, path); tt = nrm(at(t, T)); uu = nrm(at(t, U)); bb = np.cross(tt, uu)
    ang = np.radians(a0 + (a1 - a0) * s ** .8 + rng.normal(0, jitter, n)); lf = np.radians(lift)
    out = bb * side[:, None] * np.cos(lf) + uu * np.sin(lf)
    d = nrm(tt * np.cos(ang)[:, None] + out * np.sin(ang)[:, None]); 
    if last is not None: d[last] = nrm(tt[last] + uu[last] * .05)
    nn = nrm(uu - (uu * d).sum(1, keepdims=True) * d); ww = np.cross(d, nn)
    u = np.linspace(0, 1, m + 1); shape = (np.clip(u, 0, 1) ** sharp) * (1 - u) ** taper; shape = shape / shape.max(); shape[0] = .16
    g = -uu if grav is None else np.broadcast_to(np.asarray(grav, float), uu.shape)
    wid = np.minimum(width, .30 * ll)
    c = p0[:, None] + ll[:, None, None] * (u[None, :, None] * d[:, None] + (droop * u ** 2.1)[None, :, None] * g[:, None])
    w = (wid[:, None] * shape[None])[..., None]
    ed = nn[:, None] * fold * w
    A, C, B = c + ww[:, None] * w + ed, c, c - ww[:, None] * w + ed
    v = np.stack([A, C, C, B], 2)                       # (n, m+1, 4, 3): the crease keeps two normals
    base = (np.arange(n)[:, None, None] * (m + 1) * 4)
    j = np.arange(m)[None, :, None]; q = np.array([0, 2])[None, None]
    i0 = base + j * 4 + q
    F = np.stack([i0, i0 + 1, i0 + 5, i0 + 4], -1).reshape(-1, 4)
    per = 2 * m; lit = np.broadcast_to(np.asarray(lit, float), n)
    tn = np.zeros(n) if tone is None else np.broadcast_to(tone, n)
    mesh.add(v, F, lit=np.repeat(lit, per), sid=sid, pos=np.repeat((np.arange(n) + .5) / n, per), kind=0, tone=np.repeat(tn, per))
    # rachis
    R = 7; a = np.linspace(0, 2 * np.pi, R, endpoint=False); Bn = np.cross(T, U)
    rad = r0 + (r1 - r0) * seg ** .8
    ring = path[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * Bn[:, None] + np.sin(a)[None, :, None] * U[:, None])
    i, k = np.meshgrid(np.arange(K - 1), np.arange(R), indexing='ij'); k2 = (k + 1) % R
    F = np.stack([i * R + k, i * R + k2, (i + 1) * R + k2, (i + 1) * R + k], -1).reshape(-1, 4)
    segmid = ((seg[:-1] + seg[1:]) / 2); reach = t[lit > .5].max() if (lit > .5).any() else -1
    mesh.add(ring, F, lit=np.repeat((segmid <= reach).astype(float), R), sid=sid, pos=np.repeat(segmid, R), kind=1, tone=0.)
    return dict(p0=p0, tip=c[:, -1], t=t, mid=c[:, m // 2])

def lens_of(s, a=None, b=None, soft=.45, lo=.5):
    """The ayahs' own lengths, compressed so that the shortest can still be seen."""
    v = LET[s][(a - 1 if a else 0):b] ** .5
    v = v / np.percentile(v, 92) if len(v) > 4 else v / v.max()
    return lo + (1 - lo) * np.clip(smooth(v, soft), 0, 1.15)

def trunk(mesh, y=0., top=.03, depth=.62, r=.098, dz=.0150, lit=0., gone=None, fade=(.10, .55), lean=0.):
    """The stem of the palm: the scars that fallen fronds leave, set on the same spiral as the fronds."""
    n = int(depth / dz); GA = math.radians(137.50776)
    for i in range(n):
        z = top - i * dz; th = i * GA; R = r * (1 + .55 * math.exp(-i * dz / .07)); q = (z - 0) 
        h, w = .062, R * 1.02; o = np.array([math.cos(th), math.sin(th), 0]); s_ = np.array([-math.sin(th), math.cos(th), 0]); up = np.array([0, 0, 1.])
        m = 6; u = np.linspace(-1, 1, m * 2 + 1); k = np.linspace(-1, 1, 9)
        U, V = np.meshgrid(u, k, indexing='ij'); wid = (1 - np.abs(U) ** 1.6) * .5 * w; a = V * wid / R
        out = R * (1 + .20 * (1 - np.abs(V) ** 1.5) * (.55 + .45 * U) * (1 - np.abs(U) ** 4)) - .010 * (np.abs(V) ** 6)
        P = out[..., None] * (np.cos(a)[..., None] * o + np.sin(a)[..., None] * s_) + (z + U * h)[..., None] * up; P[..., 1] += y; P[..., 0] += lean * (z ** 2)
        a_, b_ = np.meshgrid(np.arange(m * 2), np.arange(8), indexing='ij'); F = np.stack([a_ * 9 + b_, a_ * 9 + b_ + 1, (a_ + 1) * 9 + b_ + 1, (a_ + 1) * 9 + b_], -1).reshape(-1, 4)
        g = np.clip((-z - fade[0]) / (fade[1] - fade[0]), 0, 1); mesh.add(P, F, lit=lit, sid=0, pos=0., kind=2, tone=0., gone=g ** .8)
def bark(name='leafbark', base=.10):
    m = mat(name, base, 0, .55); nt = m.node_tree; b = nt.nodes['Principled BSDF']; o = nt.nodes['Material Output']; t = nt.nodes.new('ShaderNodeBsdfTransparent'); x = nt.nodes.new('ShaderNodeMixShader'); a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'gone'
    nt.links.new(a.outputs['Fac'], x.inputs[0]); nt.links.new(b.outputs[0], x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); return m
def goldbark(): m = bark('goldbark', .74); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .42; return m
# ---- light and matter: everything is rendered in grey; colour comes later, from the theme
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, base, metal, rough, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (base, base, base, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    for key, val in k.items(): b.inputs[key.replace('_', ' ')].default_value = val
    return m
def area(loc, target, size, power, size_y=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    from mathutils import Vector
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def world(top=.25, bottom=.02):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree
    bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); mp = nt.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value = -1; mp.inputs['From Max'].default_value = 1; mp.inputs['To Min'].default_value = bottom; mp.inputs['To Max'].default_value = top
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], mp.inputs['Value']); nt.links.new(mp.outputs[0], bg.inputs['Strength'])
def camera(loc, target, ortho=None, lens=50, dof=None, fstop=2.8, up='Y'):
    from mathutils import Vector
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', up).to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    else: c.lens = lens
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o; return o
def frame(W, H): r = bpy.context.scene.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100   # before project()
def project(points):
    """Where points of the scene fall in the picture, 0..1 from the top left."""
    from bpy_extras.object_utils import world_to_camera_view as w; from mathutils import Vector
    bpy.context.view_layer.update()
    return [(p.x, 1 - p.y) for p in (w(bpy.context.scene, bpy.context.scene.camera, Vector(q)) for q in points)]
def render(path, W, H, spp=48, exr=True, denoise=True, bounces=6):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = denoise; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = bounces; s.cycles.caustics_reflective = False
    s.render.film_transparent = True; s.render.resolution_x = W; s.render.resolution_y = H; s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'Raw' if exr else 'Standard'; s.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; s.cycles.filter_width = 1.3
    s.render.image_settings.file_format = 'OPEN_EXR' if exr else 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    s.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('rendered', path, f'{time.time() - t:.0f}s')
def ids(path, W, H, key):
    """The same view, each face painted with its own value: which leaves are gold, which surah, which ayah."""
    s = bpy.context.scene; m = bpy.data.materials.new('id' + key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = key
    nt.links.new(a.outputs['Fac'], e.inputs['Color']); nt.links.new(e.outputs[0], o.inputs[0])
    old = s.view_layers[0].material_override; s.view_layers[0].material_override = m
    render(path, W, H, spp=16, denoise=False, bounces=0); s.view_layers[0].material_override = old
def passes(name, W, H, spp, gold=True, keys=('lit',), glow_spp=None, power=6.):
    """Four grey pictures of one view: the light on the leaves, the light the gilded leaves shed, and who is who."""
    s = bpy.context.scene; render(f'{WORK}/{name}.exr', W, H, spp)
    for k in keys: ids(f'{WORK}/{name}_{k}.exr', W, H, k)
    if not gold: return
    hidden = [o for o in s.objects if o.type == 'LIGHT']; 
    for o in hidden: o.hide_render = True
    old = s.world; w = bpy.data.worlds.new('dark'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; s.world = w
    keep = []
    for m in bpy.data.materials:
        if m.name.startswith('gold'):
            b = m.node_tree.nodes['Principled BSDF']; keep.append((b, b.inputs['Emission Strength'].default_value, b.inputs['Metallic'].default_value))
            b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = power; b.inputs['Metallic'].default_value = 0
        if m.name.startswith('leaf'):
            b = m.node_tree.nodes['Principled BSDF']; keep.append((b, None, b.inputs['Base Color'].default_value[:])); b.inputs['Base Color'].default_value = (.5, .5, .5, 1)
    render(f'{WORK}/{name}_glow.exr', W // 2, H // 2, glow_spp or max(16, spp // 2), bounces=3)
    for o in hidden: o.hide_render = False
    s.world = old
    for b, e, x in keep:
        if e is None: b.inputs['Base Color'].default_value = x
        else: b.inputs['Emission Strength'].default_value = e; b.inputs['Metallic'].default_value = x
