"""Rooftops at night, sky left transparent so the site can draw the real moon and stars.

Run: Blender -b -P assets/blender/roofs.py -- <night|dawn> [samples] [width]
"""
import bpy, math, random, sys, os
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
MOOD = args[0]
SAMPLES = int(args[1]) if len(args) > 1 else 64
WIDTH = int(args[2]) if len(args) > 2 else 2400
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NIGHT = MOOD == "night"
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "METAL"
p.get_devices()
for d in p.devices: d.use = True
s.cycles.device, s.cycles.samples, s.cycles.use_denoising = "GPU", SAMPLES, True
s.render.film_transparent = True
s.render.image_settings.color_mode = "RGBA"
s.render.resolution_x, s.render.resolution_y = WIDTH, int(WIDTH * 0.34)
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.10, 0.17, 0.40, 1) if NIGHT else (0.86, 0.74, 0.86, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.30 if NIGHT else 0.8
FOG = (0.016, 0.030, 0.072, 1) if NIGHT else (0.86, 0.76, 0.88, 1)
rnd = random.Random(12)


def material(name, col, kind):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; n, l = t.nodes, t.links
    b, out = n["Principled BSDF"], n["Material Output"]
    b.inputs["Roughness"].default_value = 0.42 if kind == "slate" else 0.85
    tc = n.new("ShaderNodeTexCoord")
    if kind == "slate":
        br = n.new("ShaderNodeTexBrick")
        br.inputs["Scale"].default_value = 1.0
        br.inputs["Brick Width"].default_value, br.inputs["Row Height"].default_value = 0.26, 0.17
        br.inputs["Mortar Size"].default_value = 0.012
        br.inputs["Color1"].default_value = (*[c * 0.65 for c in col], 1)
        br.inputs["Color2"].default_value = (*[c * 1.35 for c in col], 1)
        br.inputs["Mortar"].default_value = (*[c * 0.15 for c in col], 1)
        l.new(tc.outputs["UV"], br.inputs["Vector"])
        l.new(br.outputs["Color"], b.inputs["Base Color"])
        bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.6; bu.inputs["Distance"].default_value = 0.04; bu.invert = True
        l.new(br.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs["Normal"], b.inputs["Normal"])
    else:
        no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 2.2, 10
        cr = n.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].color = (*[c * 0.5 for c in col], 1); cr.color_ramp.elements[1].color = (*col, 1)
        l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs["Fac"], cr.inputs["Fac"]); l.new(cr.outputs["Color"], b.inputs["Base Color"])
    cd, mr, em, mx = n.new("ShaderNodeCameraData"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeEmission"), n.new("ShaderNodeMixShader")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 9, 95
    mr.inputs["To Max"].default_value = 0.96
    em.inputs["Color"].default_value = FOG
    l.new(cd.outputs["View Distance"], mr.inputs["Value"]); l.new(mr.outputs["Result"], mx.inputs["Fac"])
    l.new(b.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs["Surface"])
    return m


# Gable windows and a steeple give the skyline a village to belong to
SL = [material("s%d" % i, c, "slate") for i, c in enumerate(((0.085, 0.10, 0.13), (0.11, 0.115, 0.13), (0.15, 0.075, 0.055)))]
WALL = material("wall", (0.42, 0.37, 0.31), "wall")
BRICK = material("brick", (0.26, 0.12, 0.085), "wall")
CLAY = material("clay", (0.36, 0.15, 0.08), "wall")
GL = bpy.data.materials.new("lit"); GL.use_nodes = True
GL.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 0.55, 0.2, 1)
GL.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.2 if NIGHT else 0.3


DARK = bpy.data.materials.new("dark"); DARK.use_nodes = True
DARK.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.01, 0.014, 0.024, 1)
DARK.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.12


def quad(vs, m, uv=None):
    me = bpy.data.meshes.new("q"); me.from_pydata(vs, [], [tuple(range(len(vs)))]); me.update()
    if uv:
        la = me.uv_layers.new()
        for i, c in enumerate(uv): la.data[i].uv = c
    me.materials.append(m)
    o = bpy.data.objects.new("q", me); bpy.context.collection.objects.link(o)
    return o


SHAPES = {}


def shape(kind, m):
    """One mesh per shape and material, shared by every copy: operators get slow in a scene this size."""
    key = (kind, m.name)
    if key not in SHAPES:
        import bmesh
        me, bm = bpy.data.meshes.new(kind), bmesh.new()
        if kind == "box": bmesh.ops.create_cube(bm, size=1)
        elif kind == "pot": bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.13, radius2=0.095, depth=0.42)
        else: bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.10, radius2=0.10, depth=0.40)
        bm.to_mesh(me); bm.free(); me.materials.append(m); SHAPES[key] = me
    return SHAPES[key]


def put(kind, m, loc, scale=(1, 1, 1), rot=(0, 0, 0)):
    o = bpy.data.objects.new(kind, shape(kind, m))
    o.location, o.scale, o.rotation_euler = loc, scale, rot
    bpy.context.collection.objects.link(o)
    return o


def box(x, y, z, sx, sy, sz, m):
    return put("box", m, (x, y, z + sz / 2), (sx, sy, sz))


def chimney(x, y, z, h):
    box(x, y, z, 1.0, 0.5, h, BRICK); box(x, y, z + h, 1.12, 0.62, 0.09, BRICK)
    for k in (-0.3, 0, 0.3):
        put("pot", CLAY, (x + k, y, z + h + 0.29))


def gable(x, y, wx, dy, zb, zr, m, lit):
    """Ridge towards us: a pale wall with a pointed top and one or two windows."""
    a, b, L = y - dy / 2, y + dy / 2, wx / 2
    sl = math.hypot(L, zr - zb)
    for k in (-1, 1):
        vs = [(x + k * (L + .18), a - .25, zb - .12), (x, a - .25, zr), (x, b, zr), (x + k * (L + .18), b, zb - .12)]
        quad(vs, m, [(0, 0), (0, sl), (dy, sl), (dy, 0)])
    quad([(x - L, a, -30), (x + L, a, -30), (x + L, a, zb), (x, a, zr - .1), (x - L, a, zb)], WALL)
    for k in ((0,) if wx < 5 else (-1, 1)):
        c, z = x + k * wx * 0.17, zb - 0.55
        g = GL if lit and k >= 0 else DARK
        box(c, a - .02, z - .08, 0.98, 0.10, 1.56, BRICK)
        for u in (-1, 1):
            for v in (0, 1): box(c + u * 0.205, a - .08, z + v * 0.71, 0.36, 0.04, 0.64, g)
    if rnd.random() < 0.8: chimney(x + rnd.choice((-1, 1)) * L * 0.45, y + 1, zr - (zr - zb) * 0.45 - .3, rnd.uniform(1.3, 2.0))


def steeple(x, y, z):
    box(x, y, -30, 3.4, 3.4, 30 + z, WALL)
    box(x, y, z, 3.7, 3.7, 0.25, BRICK)
    v = [(x - 1.9, y - 1.9, z + .25), (x + 1.9, y - 1.9, z + .25), (x + 1.9, y + 1.9, z + .25), (x - 1.9, y + 1.9, z + .25), (x, y, z + 7.5)]
    for i in range(4): quad([v[i], v[(i + 1) % 4], v[4]], SL[0], [(0, 0), (3.8, 0), (1.9, 7)])
    box(x, y - 1.72, z - 2.4, 0.8, 0.06, 1.7, DARK)


def house(x, y, wx, dy, zb, zr, m, chim=True, lit=False):
    """Ridge along x. zb: gutter height, zr: ridge height."""
    a, b, L = y - dy / 2, y + dy / 2, wx / 2
    sl = math.hypot(dy / 2, zr - zb)
    quad([(x - L, a, zb), (x + L, a, zb), (x + L, y, zr), (x - L, y, zr)], m, [(0, 0), (wx, 0), (wx, sl), (0, sl)])
    quad([(x + L, b, zb), (x - L, b, zb), (x - L, y, zr), (x + L, y, zr)], m, [(0, 0), (wx, 0), (wx, sl), (0, sl)])
    for sx in (-1, 1): quad([(x + sx * (L - .1), a + .1, -30), (x + sx * (L - .1), b - .1, -30), (x + sx * (L - .1), b - .1, zb), (x + sx * (L - .1), y, zr - .05), (x + sx * (L - .1), a + .1, zb)], WALL)
    quad([(x - L + .1, a + .15, -30), (x + L - .1, a + .15, -30), (x + L - .1, a + .15, zb), (x - L + .1, a + .15, zb)], WALL)
    k = int(wx / 0.42)
    for i in range(k):
        put("tile", CLAY if m == SL[2] else SL[1], (x - L + 0.21 + i * wx / k, y, zr + 0.01), rot=(0, math.pi / 2, 0))
    if chim: chimney(x + rnd.uniform(-L + 1, L - 1), y + rnd.uniform(-.3, .3), zr - 0.5, rnd.uniform(1.1, 1.9))
    if rnd.random() < 0.6:
        u, q = rnd.uniform(-L + 1.2, L - 1.6), 0.45
        yy, zz = a + (dy / 2) * q, zb + (zr - zb) * q
        ny, nz = -(zr - zb) / sl, (dy / 2) / sl
        f = lambda i, j: (x + u + i, yy + (dy / 2) / sl * j + ny * .05, zz + (zr - zb) / sl * j + nz * .05)
        quad([f(0, 0), f(.8, 0), f(.8, 1.1), f(0, 1.1)], GL if lit else SL[0])


# Nearest ridge, long and bare: this is where the cats walk
house(0, 5.4, 60, 7, -3.4, 0.0, SL[0], False)
chimney(-7.4, 5.5, -0.5, 1.9)
chimney(8.6, 5.6, -0.5, 1.5)
y = 15
row = 0
while y < 120:
    x = -y * 1.05 - rnd.uniform(0, 5)
    while x < y * 1.05 + 6:
        front = rnd.random() < 0.42
        wx = rnd.uniform(4.2, 6.6) if front else rnd.uniform(6, 12)
        zr = -1.5 + row * 0.10 + rnd.uniform(-1.9, 1.7)
        if front: gable(x + wx / 2, y + rnd.uniform(-1.5, 1.5), wx, 7.5, zr - rnd.uniform(2.4, 3.4), zr, rnd.choice(SL), rnd.random() < 0.34)
        else: house(x + wx / 2, y + rnd.uniform(-1.5, 1.5), wx, rnd.uniform(6, 8.5), zr - rnd.uniform(2.4, 3.6), zr, rnd.choice(SL), rnd.random() < 0.85, rnd.random() < 0.10)
        x += wx + rnd.uniform(-.2, 1.2)
    y += 9.5
    row += 1

steeple(21, 62, 4.2)
sun = bpy.data.lights.new("m", "SUN")
sun.energy, sun.color, sun.angle = (1.5, (0.55, 0.70, 1.0), 0.03) if NIGHT else (3.2, (1.0, 0.72, 0.58), 0.03)
o = bpy.data.objects.new("m", sun); o.rotation_euler = (math.radians(62), 0, math.radians(-58 if NIGHT else 60)); bpy.context.collection.objects.link(o)
c = bpy.data.cameras.new("c"); c.lens = 30
co = bpy.data.objects.new("c", c); co.location = (0, -5.4, 2.5)
co.rotation_euler = (Vector((0, 20, 1.0)) - co.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.collection.objects.link(co); s.camera = co
s.view_settings.view_transform = "AgX"
s.render.filepath = f"{ROOT}/renders/roofs-{MOOD}.png"
bpy.ops.render.render(write_still=True)
print("DONE roofs", MOOD)
