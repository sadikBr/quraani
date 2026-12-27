"""stage.py in.npz out.npz : lights a relief like a museum photograph and returns grey light + material masks.
z height (pt), m1 = gold, enamel, pearl ; m2 = silk, wood, paper ; ro roughness ; al grey albedo ; meta json"""
import bpy, sys, json, numpy as np, os, time, OpenEXR
I = np.load(sys.argv[1]); meta = json.loads(str(I['meta'])); z = I['z'].astype(np.float32); H, W = z.shape
px = meta.get('px', 1 / 3)                      # pt per mesh cell
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
nv = H * W; x = (np.arange(W) - (W - 1) / 2) * px; y = ((H - 1) / 2 - np.arange(H)) * px
co = np.empty((H, W, 3), np.float32); co[..., 0] = x[None]; co[..., 1] = y[:, None]; co[..., 2] = z
idx = np.arange(nv, dtype=np.int32).reshape(H, W)
q = np.stack([idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:], idx[:-1, :-1]], -1).reshape(-1)
me = bpy.data.meshes.new('m'); nf = (H - 1) * (W - 1)
me.vertices.add(nv); me.vertices.foreach_set('co', co.ravel()); me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', q)
me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(0, nf * 4, 4, dtype=np.int32)); me.update(calc_edges=False)
me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
def attr(name, a):
    c = np.ones((H, W, 4), np.float32); c[..., :3] = a; t = me.attributes.new(name, 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', c.ravel())
attr('m1', I['m1']); attr('m2', I['m2']); attr('ra', np.stack([I['ro'], I['al'], I['gv']], -1))
ob = bpy.data.objects.new('o', me); sc.collection.objects.link(ob); del co, q, idx, z
I = None
mat = bpy.data.materials.new('s'); mat.use_nodes = True; N = mat.node_tree.nodes; K = mat.node_tree.links; N.clear()
def nd(t, **k):
    n = N.new(t)
    for a, b in k.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_', ' ')].default_value = b
        else: setattr(n, a, b)
    return n
def at(name): n = nd('ShaderNodeAttribute', attribute_name=name); s = nd('ShaderNodeSeparateColor'); K.new(n.outputs['Color'], s.inputs[0]); return n, s
a1, s1 = at('m1'); a2, s2 = at('m2'); a3, s3 = at('ra')
grey = nd('ShaderNodeCombineColor'); [K.new(s3.outputs[1], grey.inputs[i]) for i in range(3)]
def bsdf(**k):
    b = nd('ShaderNodeBsdfPrincipled', **k); K.new(s3.outputs[0], b.inputs['Roughness']); return b
base = bsdf(); K.new(grey.outputs[0], base.inputs['Base Color']); base.inputs['Specular IOR Level'].default_value = meta.get('spec', .45)
gold = bsdf(_Metallic=1.); gvc = nd('ShaderNodeCombineColor'); [K.new(s3.outputs[2], gvc.inputs[i]) for i in range(3)]; K.new(gvc.outputs[0], gold.inputs['Base Color'])
enam = bsdf(); K.new(grey.outputs[0], enam.inputs['Base Color']); enam.inputs['Coat Weight'].default_value = .6; enam.inputs['Coat Roughness'].default_value = .22; enam.inputs['Specular IOR Level'].default_value = .2; enam.inputs['Coat IOR'].default_value = 1.6
pearl = bsdf(); K.new(grey.outputs[0], pearl.inputs['Base Color']); pearl.inputs['Metallic'].default_value = .35; pearl.inputs['Coat Weight'].default_value = .8; pearl.inputs['Coat Roughness'].default_value = .12
silk = bsdf(); K.new(grey.outputs[0], silk.inputs['Base Color']); silk.inputs['Sheen Weight'].default_value = .5; silk.inputs['Sheen Roughness'].default_value = .3; silk.inputs['Metallic'].default_value = .55; silk.inputs['Anisotropic'].default_value = .6
cur = base
for s, b in ((s2.outputs[0], silk), (s1.outputs[2], pearl), (s1.outputs[1], enam), (s1.outputs[0], gold)):
    m = nd('ShaderNodeMixShader'); K.new(s, m.inputs[0]); K.new(cur.outputs[0], m.inputs[1]); K.new(b.outputs[0], m.inputs[2]); cur = m
out = nd('ShaderNodeOutputMaterial'); K.new(cur.outputs[0], out.inputs[0])
vl = sc.view_layers[0]
for nm, a in (('M1', a1), ('M2', a2)):
    v = vl.aovs.add(); v.name = nm; v.type = 'COLOR'; o = nd('ShaderNodeOutputAOV'); o.aov_name = nm; K.new(a.outputs['Color'], o.inputs['Color'])
me.materials.append(mat)
# ---- the room: dark, one large softbox high on the left, a long dim strip low on the right, a graded ceiling
EH, EW = 512, 1024; v, u = np.mgrid[0:EH, 0:EW]; el = (v + .5) / EH * np.pi - np.pi / 2; az = (u + .5) / EW * 2 * np.pi - np.pi
d = np.stack([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)], -1)   # approx Blender convention, checked by eye below
d = np.stack([-np.cos(el) * np.sin(az - np.pi / 2) * -1, np.cos(el) * np.cos(az - np.pi / 2) * -1, np.sin(el)], -1)
# Blender: u = 0.5 - atan2(dy, dx)/2pi  ->  invert exactly
ang = (0.5 - (u + .5) / EW) * 2 * np.pi; d = np.stack([np.cos(el) * np.cos(ang), np.cos(el) * np.sin(ang), np.sin(el)], -1)
def box(c, hw, hh, soft):
    c = np.array(c, float); c /= np.linalg.norm(c); up = np.array([0, 0, 1.]); r = np.cross(up, c); r /= np.linalg.norm(r); t = np.cross(c, r)
    w = d @ c; X = (d @ r) / np.maximum(w, 1e-3); Y = (d @ t) / np.maximum(w, 1e-3)
    f = lambda a, h: 1 / (1 + np.exp((np.abs(a) - h) / soft))
    return np.where(w > 0, f(X, hw) * f(Y, hh), 0)
R = meta.get('room', {}); E = np.zeros((EH, EW))
E += R.get('key', 26) * box(R.get('keydir', (-.62, .62, .55)), .34, .26, .03)
E += R.get('strip', 5) * box((.95, -.25, .42), .55, .07, .02)
E += R.get('ceil', 1.) * np.clip(d[..., 2], 0, 1) ** 1.5 * np.clip(.42 + 1.5 * (-d[..., 0] * .6 + d[..., 1] * .75), 0.05, 2.2)
E += R.get('glint', 0) * box(R.get('glintdir', (.07, .05, .99)), .17, .14, .05)
E += R.get('fill', .10)
wi = bpy.data.images.new('e', EW, EH, float_buffer=True); pe = np.ones((EH, EW, 4), np.float32); pe[..., :3] = E[..., None]; wi.pixels.foreach_set(pe.ravel())
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; wn = wo.node_tree; et = wn.nodes.new('ShaderNodeTexEnvironment'); et.image = wi
wn.links.new(et.outputs[0], wn.nodes['Background'].inputs[0]); wo.cycles.sampling_method = 'MANUAL'; wo.cycles.sample_map_resolution = 1024
# ---- camera
cam = bpy.data.cameras.new('c'); co_ = bpy.data.objects.new('c', cam); sc.collection.objects.link(co_); sc.camera = co_; cam.type = 'ORTHO'
cam.clip_end = 5000; vw, vh = meta.get('view', (W * px, H * px)); cam.ortho_scale = max(vw, vh); import math
tilt = math.radians(meta.get('tilt', 0)); co_.location = (0, -math.sin(tilt) * 1500 - meta.get('shift', 0), math.cos(tilt) * 1500); co_.rotation_euler = (tilt, 0, 0)
r = sc.render; r.engine = 'CYCLES'; sf = meta.get('out', 3); r.resolution_x = round(vw * sf); r.resolution_y = round(vh * sf); r.film_transparent = True
c = sc.cycles; c.samples = meta.get('spp', 48); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 3
c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.sample_clamp_indirect = 4; c.filter_width = 1.2; r.threads_mode = 'FIXED'; r.threads = 2
sc.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'
ex = sys.argv[2] + '.exr'; r.filepath = ex; t = time.time(); bpy.ops.render.render(write_still=True)
ch = OpenEXR.File(ex).channels(); names = list(ch.keys())
def get(k):
    for n in names:
        if k in n:
            p = ch[n].pixels
            if p.ndim == 3: return p[..., :3].astype(np.float32)
    f = lambda c_: next(ch[n].pixels for n in names if k in n and n.endswith('.' + c_)); return np.stack([f('R'), f('G'), f('B')], -1).astype(np.float32)
np.savez(sys.argv[2], L=get('Combined')[..., 1], m1=get('M1'), m2=get('M2')); os.remove(ex); print('STAGE', round(time.time() - t), 's', names[:6])
