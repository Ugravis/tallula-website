"""Still lifes of the story's objects, modelled in code and rendered with Cycles.

Run: Blender -b -P assets/blender/objects.py -- <object|all> <night|dawn> [samples] [width]
"""
import bpy, math, random, sys
from mathutils import Vector, Matrix, Euler

args = sys.argv[sys.argv.index("--") + 1:]
WHAT, MOOD = args[0], args[1]
SAMPLES = int(args[2]) if len(args) > 2 else 64
WIDTH = int(args[3]) if len(args) > 3 else 1600
OUT = bpy.path.abspath("//") or ""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
random.seed(4)
C = bpy.context


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"
    p.get_devices()
    for d in p.devices:
        d.use = True
    s.cycles.device = "GPU"
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 14
    s.cycles.transmission_bounces = 12
    s.cycles.caustics_refractive = True
    s.render.resolution_x = WIDTH
    s.render.resolution_y = int(WIDTH * 9 / 16)
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast" if MOOD == "night" else "None"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.0012, 0.0018, 0.004, 1) if MOOD == "night" else (0.80, 0.77, 0.86, 1)
    bg.inputs[1].default_value = 1.0 if MOOD == "night" else 0.75


def mat(name, color, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k, v in kw.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m


def nodes(m):
    t = m.node_tree
    return t, t.nodes, t.links, t.nodes["Principled BSDF"]


def bumpy(m, scale=8, strength=0.3, detail=4, distance=0.02, rough=None, tint=None, coord="Object"):
    """Adds noise relief, uneven roughness and a second colour in the hollows."""
    t, n, l, b = nodes(m)
    tc = n.new("ShaderNodeTexCoord")
    no = n.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = scale
    no.inputs["Detail"].default_value = detail
    l.new(tc.outputs[coord], no.inputs["Vector"])
    bu = n.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = strength
    bu.inputs["Distance"].default_value = distance
    l.new(no.outputs["Fac"], bu.inputs["Height"])
    l.new(bu.outputs["Normal"], b.inputs["Normal"])
    if rough:
        r = n.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.35, 0.65
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = rough
        l.new(no.outputs["Fac"], r.inputs["Value"])
        l.new(r.outputs["Result"], b.inputs["Roughness"])
    if tint:
        n2 = n.new("ShaderNodeTexNoise")
        n2.inputs["Scale"].default_value = scale * 0.45
        n2.inputs["Detail"].default_value = 8
        l.new(tc.outputs[coord], n2.inputs["Vector"])
        cr = n.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.28, 0.50
        cr.color_ramp.elements[0].color = (*tint, 1)
        cr.color_ramp.elements[1].color = b.inputs["Base Color"].default_value
        l.new(n2.outputs["Fac"], cr.inputs["Fac"])
        l.new(cr.outputs["Color"], b.inputs["Base Color"])
    return m


def mesh(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def lathe(name, profile, m, steps=128, warp=None):
    v, f, k = [], [], len(profile)
    for i in range(steps):
        a = 2 * math.pi * i / steps
        for r, z in profile:
            q = warp(a, r, z) if warp else r
            v.append((q * math.cos(a), q * math.sin(a), z))
    for i in range(steps):
        j = (i + 1) % steps
        for p in range(k - 1):
            f.append((i * k + p, j * k + p, j * k + p + 1, i * k + p + 1))
    o = mesh(name, v, f, m)
    mo = o.modifiers.new("w", "WELD")
    mo.merge_threshold = 0.0005
    return o


def tube(name, pts, r, m, cyclic=False, radii=None):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 5
    s = cu.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
        s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = cyclic
    s.use_endpoint_u = not cyclic
    s.order_u = 4
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o


def area(loc, target, size, power, color, sy=None):
    d = bpy.data.lights.new("a", "AREA")
    d.energy, d.color, d.size = power, color, size
    if sy:
        d.shape, d.size_y = "RECTANGLE", sy
    o = bpy.data.objects.new("a", d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    return o


def camera(loc, target, lens=85, fstop=5.6):
    d = bpy.data.cameras.new("c")
    d.lens = lens * 0.62
    d.dof.use_dof = True
    d.dof.aperture_fstop = fstop
    d.dof.focus_distance = (Vector(target) - Vector(loc)).length
    o = bpy.data.objects.new("c", d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o


def stage(z=0.0, floor="wood"):
    """Dark table at night, pale limewashed board at dawn, with the same light direction."""
    if MOOD == "night":
        m = mat("floor", (0.016, 0.012, 0.012), 0.5, 0, Specular_IOR_Level=0.22)
        bumpy(m, 3.5, 0.25, 9, 0.02, rough=(0.42, 0.66))
        area((-3.2, -1.8, 4.2), (0, 0, 0.6), 1.3, 330, (1.0, 0.86, 0.68))
        area((3.4, 2.6, 1.9), (0, 0, 0.7), 0.7, 170, (0.36, 0.56, 1.0), 2.6)
        area((-3.6, 2.8, 1.2), (0, 0, 0.6), 0.5, 60, (0.45, 0.62, 1.0), 2.2)
    else:
        m = mat("floor", (0.72, 0.68, 0.78), 0.55)
        bumpy(m, 3.5, 0.12, 9, 0.02)
        area((-3.4, -1.6, 3.6), (0, 0, 0.5), 1.0, 330, (1.0, 0.83, 0.70))
        area((3.0, 2.0, 3.0), (0, 0, 0.6), 3.0, 70, (0.72, 0.72, 1.0))
    v = [(-30, -30, z), (30, -30, z), (30, 30, z), (-30, 30, z)]
    mesh("floor", v, [(0, 1, 2, 3)], m, False)


def brass(name="brass", c=(0.83, 0.52, 0.17), dark=(0.20, 0.09, 0.02), s=9):
    return bumpy(mat(name, c, 0.3, 1.0), s, 0.35, 5, 0.03, rough=(0.16, 0.48), tint=dark)


# ---------------------------------------------------------------- locket
def heart(t, k=1.0):
    x = 16 * math.sin(t) ** 3
    y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
    return x / 16 * k, (y + 2.5) / 16 * k


def dome(name, m, depth, side, relief=0.0):
    A, S = 180, 46
    v, f = [(0, 0, side * depth)], []
    for j in range(1, S + 1):
        s = j / S
        for i in range(A):
            x, y = heart(2 * math.pi * i / A)
            z = depth * (1 - s ** 2.6) ** 0.55
            if relief:
                ring = math.exp(-((s - 0.80) / 0.018) ** 2) + math.exp(-((s - 0.72) / 0.012) ** 2)
                rays = max(0, math.cos(i / A * 2 * math.pi * 30)) ** 3 * (0.36 < s < 0.68)
                z += relief * (ring - 0.55 * rays * math.sin((s - 0.36) / 0.32 * math.pi))
            v.append((x * s, y * s, side * z))
    for i in range(A):
        f.append((0, 1 + i, 1 + (i + 1) % A))
    for j in range(S - 1):
        for i in range(A):
            a, b = 1 + j * A + i, 1 + j * A + (i + 1) % A
            f.append((a, a + A, b + A, b))
    o = mesh(name, v, f, m)
    so = o.modifiers.new("s", "SOLIDIFY")
    so.thickness = 0.03
    return o


def flame(m, h, lean, x, y, w):
    n, pts = 22, []
    for i in range(n + 1):
        u = i / n
        c = lean * u * u * h + 0.10 * h * math.sin(u * 5.2) * u
        r = w * 1.45 * (math.sin(min(1, u ** 0.8 * 0.93 + 0.07) * math.pi) ** 0.72) * (1 - u * 0.35) + 0.003
        pts.append((c, u * h, r))
    v, f, K = [], [], 14
    for cx, cy, r in pts:
        for k in range(K):
            a = 2 * math.pi * k / K
            v.append((cx + r * math.cos(a), cy, 0.42 * r * math.sin(a)))
    for i in range(n):
        for k in range(K):
            q = (k + 1) % K
            f.append((i * K + k, i * K + q, (i + 1) * K + q, (i + 1) * K + k))
    f.append(tuple(range(K)))
    o = mesh("flame", v, f, m)
    o.location = (x, y, 0)
    return o


def locket():
    m = brass()
    group = bpy.data.objects.new("locket", None)
    bpy.context.collection.objects.link(group)
    parts = []
    front = dome("front", m, 0.27, 1, 0.022)
    front.matrix_world = Matrix.Translation((-0.98, 0, 0.02)) @ Matrix.Rotation(math.radians(-19), 4, "Y") @ Matrix.Translation((0.98, 0, 0.02))
    back = dome("back", m, 0.20, -1)
    parts += [front, back]
    for z, o in ((0.02, front), (-0.01, None)):
        rim = [(*heart(2 * math.pi * i / 90, 1.012), 0) for i in range(90)]
        r = tube("rim", rim, 0.026, m, True)
        if o:
            r.matrix_world = o.matrix_world.copy()
        parts.append(r)
        for i in range(108):
            x, y = heart(2 * math.pi * i / 108, 1.05)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.024, location=(0, 0, 0))
            b = bpy.context.object
            b.data.materials.append(m)
            bpy.ops.object.shade_smooth()
            b.matrix_world = (o.matrix_world if o else Matrix()) @ Matrix.Translation((x, y, 0))
            parts.append(b)
    for h, lean, x, y, w in ((1.02, 0.02, 0, 0.62, 0.17), (0.80, -0.16, -0.17, 0.66, 0.13), (0.80, 0.18, 0.17, 0.66, 0.13),
                             (0.58, -0.38, -0.33, 0.70, 0.10), (0.58, 0.40, 0.33, 0.70, 0.10), (0.36, -0.60, -0.46, 0.72, 0.07), (0.36, 0.62, 0.46, 0.72, 0.07)):
        parts.append(flame(m, h, lean, x, y, w))
    paper = bumpy(mat("paper", (0.80, 0.70, 0.52), 0.9), 14, 0.5, 6, 0.02)
    for k in range(3):
        p = mesh("p", [(-0.42, -0.36, 0), (0.44, -0.30, 0.03), (0.42, 0.28, 0.02), (-0.44, 0.24, 0)], [(0, 1, 2, 3)], paper, False)
        p.matrix_world = Matrix.Translation((0.46, 0.08, 0.05 + 0.035 * k)) @ Matrix.Rotation(math.radians(4 * k - 5), 4, "Z") @ Matrix.Rotation(math.radians(-6 - 3 * k), 4, "Y")
        parts.append(p)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.085, minor_radius=0.02, location=(0, 1.70, 0))
    ring = bpy.context.object
    ring.data.materials.append(m)
    parts.append(ring)
    for s in (-1, 1):
        for i in range(46):
            u = i / 45
            x, y = s * (0.05 + 0.62 * u ** 0.8), 1.76 + 2.3 * u
            bpy.ops.mesh.primitive_torus_add(major_radius=0.036, minor_radius=0.0105, major_segments=20, minor_segments=8)
            q = bpy.context.object
            q.data.materials.append(m)
            a = math.atan2(2.3, s * 0.62 * 0.9)
            q.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Scale(1.5, 4, (1, 0, 0)) @ Matrix.Rotation(math.radians(90 * (i % 2)), 4, "X")
            parts.append(q)
    for p in parts:
        w = p.matrix_world.copy()
        p.parent = group
        p.matrix_world = w
    group.rotation_euler = (math.radians(90), 0, math.radians(-16))
    group.location = (0, 0, 1.02)
    group.scale = (0.62,) * 3
    stage(0)
    camera((0.0, -6.6, 1.35), (0, 0, 1.18), 80, 4)


# ---------------------------------------------------------------- mirror
def leaf(m, seed):
    r = random.Random(seed)
    N, M, v, f = 9, 5, [], []
    curl, wid = r.uniform(0.10, 0.34), r.uniform(0.28, 0.40)
    for i in range(N):
        u = i / (N - 1)
        w = wid * math.sin(math.pi * min(1, u * 0.92 + 0.06)) ** 0.8
        for j in range(M):
            t = j / (M - 1) * 2 - 1
            v.append((u, t * w * 0.5, curl * u * u + 0.10 * abs(t) ** 1.5 * w + 0.015 * math.sin(u * 20 + j)))
    for i in range(N - 1):
        for j in range(M - 1):
            a = i * M + j
            f.append((a, a + 1, a + M + 1, a + M))
    o = mesh("leaf", v, f, m)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.012
    b = o.modifiers.new("b", "SUBSURF")
    b.levels = b.render_levels = 1
    return o


def mirror():
    gold = bumpy(mat("gold", (0.92, 0.62, 0.22), 0.3, 1.0), 12, 0.2, 5, 0.02, rough=(0.18, 0.46), tint=(0.42, 0.20, 0.05))
    root = bpy.data.objects.new("root", None)
    bpy.context.collection.objects.link(root)
    protos = [leaf(gold, i) for i in range(7)]
    for p in protos:
        p.location = (0, 80, 0)
    W, H = 1.62, 1.08
    per = 2 * (W + H)
    for layer, (n, off, size, lift) in enumerate(((170, 0.09, 0.19, 0.0), (190, 0.05, 0.18, 0.04), (190, 0.01, 0.16, 0.075), (180, -0.03, 0.14, 0.10), (150, -0.065, 0.11, 0.12))):
        for i in range(n):
            d = (i + random.random() * 0.7) / n * per
            if d < W: x, z, a = d - W / 2, H / 2, 90
            elif d < W + H: x, z, a = W / 2, H / 2 - (d - W), 0
            elif d < 2 * W + H: x, z, a = W / 2 - (d - W - H), -H / 2, -90
            else: x, z, a = -W / 2, -H / 2 + (d - 2 * W - H), 180
            ar = math.radians(a)
            x += math.cos(ar) * off; z += math.sin(ar) * off
            o = bpy.data.objects.new("l", random.choice(protos).data)
            bpy.context.collection.objects.link(o)
            for mo in ("SOLIDIFY", "SUBSURF"):
                k = o.modifiers.new(mo, mo)
                if mo == "SOLIDIFY": k.thickness = 0.012
            o.parent = root
            s = size * random.uniform(0.75, 1.2)
            o.matrix_local = (Matrix.Translation((x, -lift - random.random() * 0.02, z)) @ Matrix.Rotation(math.radians(90), 4, "X")
                              @ Matrix.Rotation(ar + math.radians(random.uniform(-48, 48)), 4, "Z") @ Matrix.Rotation(math.radians(random.uniform(-26, 4)), 4, "Y") @ Matrix.Scale(s, 4))
    g = mat("glass", (0.55, 0.60, 0.68), 0.04, 1.0)
    t, n, l, b = nodes(g)
    tc, no, cr = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB")
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 5.5, 12
    l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs["Fac"], cr.inputs["Fac"])
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.33, 0.46
    cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (0.03, 0.03, 0.035, 1), (0.50, 0.56, 0.64, 1)
    l.new(cr.outputs["Color"], b.inputs["Base Color"])
    e = 0.02
    gl = mesh("mirror", [(-W / 2 - e, -0.02, -H / 2 - e), (W / 2 + e, -0.02, -H / 2 - e), (W / 2 + e, -0.02, H / 2 + e), (-W / 2 - e, -0.02, H / 2 + e)], [(0, 1, 2, 3)], g, False)
    gl.parent = root
    bk = mesh("back", [(-W / 2 - .1, 0.03, -H / 2 - .1), (W / 2 + .1, 0.03, -H / 2 - .1), (W / 2 + .1, 0.03, H / 2 + .1), (-W / 2 - .1, 0.03, H / 2 + .1)], [(0, 1, 2, 3)], mat("bk", (0.05, 0.025, 0.012), 0.8), False)
    bk.parent = root
    root.rotation_euler = (math.radians(-9), 0, math.radians(17))
    root.location = (0, 0, H / 2 + 0.20)
    stage(0)
    # What the glass sees: a soft blue window far on the right
    area((5.5, -7.5, 3.4), (0, 0, 0.8), 1.2, 7 if MOOD == "night" else 40, (0.45, 0.62, 1.0), 2.6)
    camera((-0.15, -6.4, 1.25), (0, 0, 0.74), 80, 4)


# ---------------------------------------------------------------- cookies
def cookie(i, m, chip, bite=False):
    r = random.Random(20 + i)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1)
    o = bpy.context.object
    from mathutils import noise
    sd = Vector((i * 7.1, 3, 1))
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        rr = 1 + 0.07 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, 0)) + sd)
        flat = math.hypot(v.co.x, v.co.y)
        z = math.copysign(abs(v.co.z) ** 0.62, v.co.z)
        z = z * (0.21 if z > 0 else 0.11)
        k = 0.05 * noise.noise(v.co * 3.4 + sd) + 0.03 * noise.noise(v.co * 9 + sd) - 0.035 * max(0, 1 - abs(noise.noise(v.co * 2.6 + sd * 2)) * 14) * (v.co.z > 0.2)
        v.co = Vector((v.co.x * rr, v.co.y * rr, z + k * (0.4 + flat * 0.6)))
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    if bite:
        for bx, by, br in ((0.98, 0.10, 0.30), (0.80, 0.52, 0.27), (0.92, -0.34, 0.26)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=br, depth=1.4, location=(bx, by, 0))
            c = bpy.context.object
            b = o.modifiers.new("b", "BOOLEAN")
            b.operation, b.object = "DIFFERENCE", c
            c.hide_render = True
            c.parent = o
    for k in range(17):
        a, d = r.uniform(0, 6.28), 0.84 * math.sqrt(r.random())
        if bite and d * math.cos(a) > 0.42: continue
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r.uniform(0.065, 0.12), location=(d * math.cos(a), d * math.sin(a), 0.185 * math.sqrt(max(0.05, 1 - d * d * 0.9)) - 0.012))
        c = bpy.context.object
        c.scale = (1, r.uniform(0.7, 1), 0.7)
        c.rotation_euler = (r.random(), r.random(), r.random() * 6)
        c.data.materials.append(chip)
        bpy.ops.object.shade_smooth()
        c.parent = o
    return o


def cookies():
    m = bumpy(mat("dough", (0.50, 0.25, 0.085), 0.85, 0, Subsurface_Weight=0.12), 26, 0.55, 10, 0.03, tint=(0.24, 0.095, 0.028))
    chip = bumpy(mat("chip", (0.028, 0.011, 0.006), 0.5), 12, 0.25, 4, 0.02)
    pl = mat("china", (0.80, 0.79, 0.76), 0.13, 0, Coat_Weight=0.6)
    t, n, l, b = nodes(pl)
    ge, sx, ma, cr = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMath"), n.new("ShaderNodeValToRGB")
    tc = n.new("ShaderNodeTexCoord")
    vl = n.new("ShaderNodeVectorMath"); vl.operation = "LENGTH"
    cb = n.new("ShaderNodeVectorMath"); cb.operation = "MULTIPLY"; cb.inputs[1].default_value = (1, 1, 0)
    l.new(tc.outputs["Object"], cb.inputs[0]); l.new(cb.outputs[0], vl.inputs[0])
    mr = n.new("ShaderNodeMapRange"); mr.inputs["From Max"].default_value = 2.0
    l.new(vl.outputs["Value"], mr.inputs["Value"]); l.new(mr.outputs["Result"], cr.inputs["Fac"])
    e = cr.color_ramp.elements
    e[0].color = e[1].color = (0.80, 0.79, 0.76, 1)
    for p, c in ((0.885, (0.80, 0.79, 0.76, 1)), (0.892, (0.09, 0.16, 0.36, 1)), (0.915, (0.10, 0.18, 0.40, 1)), (0.922, (0.80, 0.79, 0.76, 1)), (0.948, (0.80, 0.79, 0.76, 1)), (0.952, (0.09, 0.16, 0.36, 1)), (0.960, (0.80, 0.79, 0.76, 1))):
        x = e.new(p); x.color = c
    l.new(cr.outputs["Color"], b.inputs["Base Color"])
    prof = [(0.0, 0.06), (1.05, 0.06), (1.18, 0.075), (1.30, 0.13), (1.50, 0.20), (1.98, 0.29), (2.0, 0.275), (1.98, 0.262), (1.5, 0.165), (1.28, 0.09), (1.15, 0.03), (1.05, 0.0), (0.98, 0.0), (0.95, 0.03), (0, 0.03)]
    p = lathe("plate", prof, pl)
    p.scale = (0.84,) * 3
    spots = [(-0.55, -0.42, 0.16, 3, 0), (0.50, -0.50, 0.16, -3, 4), (0.62, 0.42, 0.17, 5, 0), (-0.42, 0.52, 0.16, -4, 3), (-0.05, -0.03, 0.37, 8, -5), (0.44, 0.02, 0.50, -10, 9)]
    for i, (x, y, z, rx, ry) in enumerate(spots):
        o = cookie(i, m, chip, i == 5)
        o.scale = (0.55,) * 3
        o.location = (x, y, z)
        o.rotation_euler = (math.radians(rx), math.radians(ry), random.random() * 6 if i != 5 else math.radians(-62))
    r = random.Random(3)
    for k in range(70):
        a, d = r.uniform(0, 6.28), r.uniform(0.6, 2.5)
        x, y = 0.5 + 0.7 * math.cos(a) * d * 0.7, -1.0 + 0.5 * math.sin(a) * d * 0.7
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r.uniform(0.008, 0.03), location=(x, y, 0.01 if math.hypot(x, y) > 1.68 else 0.20 if math.hypot(x, y) > 1.2 else 0.07))
        bpy.context.object.data.materials.append(m)
    stage(0)
    camera((0.1, -6.8, 2.75), (0.02, -0.05, 0.28), 72, 4)


# ---------------------------------------------------------------- perfume
def bottle(liquid=(0.95, 0.42, 0.08), tag=True):
    glass = mat("glass", (0.985, 0.99, 1.0), 0.0, 0, Transmission_Weight=1.0, IOR=1.48)
    liq = mat("liq", liquid, 0.0, 0, Transmission_Weight=1.0, IOR=1.36)
    t, n, l, b = nodes(liq)
    va = n.new("ShaderNodeVolumeAbsorption")
    va.inputs["Color"].default_value = (*liquid, 1); va.inputs["Density"].default_value = 2.2
    l.new(va.outputs[0], n["Material Output"].inputs["Volume"])
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    flute = lambda a, r, z: r * (1 + 0.022 * math.cos(a * 16) * (0.25 < z < 1.02))
    outer = [(0, 0.0), (0.50, 0.0), (0.60, 0.03), (0.66, 0.12), (0.69, 0.35), (0.68, 0.62), (0.62, 0.86), (0.48, 1.04), (0.30, 1.14), (0.205, 1.20), (0.19, 1.30), (0.19, 1.36), (0.26, 1.385), (0.27, 1.42), (0.22, 1.44), (0.14, 1.44)]
    inner = [(0.125, 1.43), (0.125, 1.22), (0.24, 1.10), (0.42, 0.99), (0.555, 0.83), (0.61, 0.62), (0.62, 0.36), (0.58, 0.18), (0.46, 0.12), (0, 0.10)]
    lathe("bottle", outer + inner, glass, 256, flute)
    fill = [(0, 0.105), (0.455, 0.125), (0.574, 0.184), (0.614, 0.36), (0.604, 0.60), (0.600, 0.66), (0, 0.66)]
    lathe("liquid", fill, liq, 160)
    st = [(0, 1.30), (0.115, 1.30), (0.12, 1.45)]
    lathe("neck", st + [(0.10, 1.47), (0, 1.47)], glass, 48)
    v, f, K = [], [], 12
    for r, z, o in ((0.09, 1.46, 0), (0.30, 1.66, 0.5), (0.335, 1.80, 0), (0.25, 1.98, 0.5), (0.13, 2.06, 0)):
        for k in range(K):
            a = 2 * math.pi * (k + o) / K
            v.append((r * math.cos(a), r * math.sin(a), z))
    for q in range(4):
        for k in range(K):
            a, b2 = q * K + k, q * K + (k + 1) % K
            c, d = a + K, b2 + K
            if q % 2 == 0: f += [(a, b2, c), (b2, d, c)]
            else: f += [(a, b2, d), (a, d, c)]
    f += [tuple(range(K))[::-1], tuple(range(4 * K, 5 * K))]
    mesh("stopper", v, f, glass, False)
    if tag:
        rib = mat("ribbon", (0.20, 0.008, 0.03), 0.42, 0, Sheen_Weight=0.7)
        for z in (1.285, 1.315):
            tube("rib", [(0.205 * math.cos(a / 24 * 6.283), 0.205 * math.sin(a / 24 * 6.283), z) for a in range(24)], 0.014, rib, True)
        tube("rib2", [(0.08, -0.20, 1.30), (0.20, -0.42, 1.26), (0.34, -0.60, 1.02), (0.44, -0.70, 0.74)], 0.009, rib)
        tube("rib3", [(-0.02, -0.21, 1.30), (-0.12, -0.42, 1.20), (-0.24, -0.62, 0.86), (-0.20, -0.74, 0.50), (-0.34, -0.76, 0.24)], 0.011, rib)
        pa = bumpy(mat("tag", (0.80, 0.71, 0.55), 0.85), 20, 0.4, 8, 0.01, tint=(0.62, 0.49, 0.32))
        g = mesh("tag", [(-0.17, 0, -0.52), (0.17, 0, -0.52), (0.17, 0, -0.08), (0.09, 0, 0), (-0.09, 0, 0), (-0.17, 0, -0.08)], [(0, 1, 2, 3, 4, 5)], pa, False)
        s = g.modifiers.new("s", "SOLIDIFY"); s.thickness = 0.012
        g.location = (0.44, -0.72, 0.76)
        g.rotation_euler = (math.radians(-14), math.radians(-9), math.radians(20))


def perfume():
    bottle()
    stage(0)
    area((0.6, 2.6, 0.9), (0, 0, 0.6), 1.0, 90 if MOOD == "night" else 40, (1.0, 0.62, 0.32))
    camera((0.12, -6.2, 1.45), (0.03, 0, 0.98), 72, 4)


# ---------------------------------------------------------------- old Bible and the folded note
def bible():
    pg = mat("pages", (0.74, 0.64, 0.47), 0.9)
    t, n, l, b = nodes(pg)
    tc, wv, no, mx = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexBrick"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 3, 9
    cr = n.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (0.50, 0.37, 0.21, 1), (0.80, 0.71, 0.55, 1)
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.32, 0.58
    l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs["Fac"], cr.inputs["Fac"]); l.new(cr.outputs["Color"], b.inputs["Base Color"])
    gild = bumpy(mat("gild", (0.86, 0.56, 0.20), 0.35, 1.0), 30, 0.3, 4, 0.01, rough=(0.25, 0.6), tint=(0.35, 0.18, 0.06))
    lea = bumpy(mat("leather", (0.045, 0.014, 0.012), 0.5), 40, 0.5, 8, 0.02)
    ink = mat("ink", (0.10, 0.065, 0.045), 0.9)
    def height(u):
        return 0.10 + 0.30 * (1 - math.exp(-u * 7)) - 0.17 * u ** 1.6
    for s in (-1, 1):
        N, v, f = 44, [], []
        for i in range(N + 1):
            u = i / N
            x, z = s * (0.02 + u * 1.42), height(u)
            v += [(x, -1.0, z), (x, 1.0, z), (x, -1.0, 0.05), (x, 1.0, 0.05)]
        top = [(4 * i, 4 * i + 4, 4 * i + 5, 4 * i + 1) for i in range(N)]
        side = [(4 * i, 4 * i + 2, 4 * i + 6, 4 * i + 4) for i in range(N)] + [(4 * i + 1, 4 * i + 5, 4 * i + 7, 4 * i + 3) for i in range(N)] + [(4 * N, 4 * N + 2, 4 * N + 3, 4 * N + 1)]
        mesh("top", v, top, pg); mesh("edge", v, side, gild)
        r = random.Random(8 + s)
        # Two columns of tiny unreadable lines, as texture only
        for col in (0.09, 0.53):
            for row in range(38):
                y = 0.84 - row * 0.044
                if s < 0 and col < 0.5 and row < 0: continue
                a, bb = col, col + 0.36 * (1 if row % 9 else r.uniform(0.3, 0.8))
                if row % 9 == 0 and row: bb = col + 0.36 * r.uniform(0.3, 0.8)
                u = a
                while u < bb:
                    w = min(r.uniform(0.012, 0.05), bb - u)
                    if w < 0.008: break
                    e = 0.003
                    x0, x1 = 0.02 + u * 1.42 * 0.98, 0.02 + (u + w) * 1.42 * 0.98
                    mesh("w", [(s * x0, y, height(u) + e), (s * x1, y, height(u + w) + e), (s * x1, y + 0.013, height(u + w) + e), (s * x0, y + 0.013, height(u) + e)], [(0, 1, 2, 3)], ink, False)
                    u += w + 0.009
    c = mesh("cover", [(-1.54, -1.08, 0), (1.54, -1.08, 0), (1.54, 1.08, 0), (-1.54, 1.08, 0)], [(0, 1, 2, 3)], lea, False)
    so = c.modifiers.new("s", "SOLIDIFY"); so.thickness = 0.09; so.offset = -1
    c.location.z = 0.045
    note = bumpy(mat("note", (0.90, 0.88, 0.83), 0.85), 10, 0.3, 6, 0.02)
    def leaf_of(w, h, z, rx, ry, rz, ox=0, oy=0):
        N, v, f = 14, [], []
        for i in range(N + 1):
            for j in range(N + 1):
                x, y = (i / N - 0.5) * w, (j / N - 0.5) * h
                fold = 0.016 * math.exp(-(x / 0.02) ** 2) + 0.012 * math.exp(-(y / 0.02) ** 2)
                v.append((x + ox, y + oy, fold + 0.02 * math.sin(x * 5 + z * 40) * math.cos(y * 4)))
        for i in range(N):
            for j in range(N):
                q = i * (N + 1) + j
                f.append((q, q + N + 1, q + N + 2, q + 1))
        o = mesh("note", v, f, note)
        k = o.modifiers.new("s", "SOLIDIFY"); k.thickness = 0.006
        o.matrix_world = (Matrix.Translation((0.66, -0.18, 0.34 + z)) @ Matrix.Rotation(math.radians(7 + ry), 4, "Y") @ Matrix.Rotation(math.radians(rz), 4, "Z") @ Matrix.Rotation(math.radians(rx), 4, "X"))
    leaf_of(0.74, 0.54, 0.0, 0, 0, 21)
    leaf_of(0.735, 0.535, 0.022, 1.5, 0, 22.5)
    leaf_of(0.73, 0.53, 0.075, 7, -2, 24)
    stage(-0.045)
    camera((0.35, -5.6, 3.3), (0.06, -0.02, 0.12), 66, 4)


# ---------------------------------------------------------------- keys, bowl
def key(m, k):
    """An old gate key lying along +x: bow with three lobes, collar, stem and bit."""
    parts = []
    ring = lambda cx, cy, r, w: tube("bow", [(cx + r * math.cos(a), cy + r * math.sin(a), 0) for a in [i * math.pi / 8 for i in range(16)]], w, m, True)
    for a in (0.5, 1.0, 1.5):
        parts.append(ring(-0.16 + 0.17 * math.cos(a * math.pi), 0.17 * math.sin(a * math.pi), 0.125, 0.030))
    parts.append(ring(-0.16, 0, 0.30, 0.022) if k else ring(-0.16, 0, 0.055, 0.03))
    stem = lathe("stem", [(0, 0), (0.075, 0), (0.09, 0.02), (0.075, 0.05), (0.05, 0.07), (0.075, 0.10), (0.05, 0.13), (0.044, 0.18), (0.042, 1.12), (0.062, 1.14), (0.062, 1.18), (0.035, 1.20), (0.0, 1.22)], m, 48)
    stem.rotation_euler = (0, math.pi / 2, 0)
    parts.append(stem)
    for x, d, w in ((0.86, 0.30, 0.055), (0.95, 0.22, 0.05), (1.05, 0.30, 0.055)) if k == 0 else ((0.92, 0.26, 0.09), (1.06, 0.18, 0.05)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -0.03 - d / 2, 0))
        o = bpy.context.object
        o.scale = (w, d, 0.045)
        o.data.materials.append(m)
        b = o.modifiers.new("b", "BEVEL"); b.width, b.segments = 0.006, 2
        parts.append(o)
    e = bpy.data.objects.new("key", None)
    bpy.context.collection.objects.link(e)
    for o in parts: o.parent = e
    return e


def keys():
    iron = bumpy(mat("iron", (0.17, 0.16, 0.16), 0.42, 1.0), 16, 0.5, 9, 0.02, rough=(0.28, 0.62), tint=(0.10, 0.045, 0.022))
    old = brass("old", (0.70, 0.47, 0.20), (0.13, 0.07, 0.025), 14)
    tube("ring", [(-0.62 + 0.42 * math.cos(a), 0.12 + 0.42 * math.sin(a), 0.055 + 0.03 * math.sin(a)) for a in [i * math.pi / 12 for i in range(24)]], 0.026, iron, True)
    for i, (m, x, y, z, rz, ry) in enumerate(((iron, -0.22, 0.02, 0.075, -24, 1.5), (old, -0.30, 0.30, 0.13, 13, 4.5))):
        e = key(m, i)
        e.location, e.scale = (x, y, z), (1.12,) * 3
        e.rotation_euler = (math.radians(3), math.radians(ry), math.radians(rz))
    stage(0)
    camera((0.1, -4.4, 3.0), (0.12, 0.02, 0.02), 74, 5)


def bowl():
    glaze = bumpy(mat("glaze", (0.10, 0.16, 0.30), 0.16, 0, Coat_Weight=0.7), 5, 0.12, 6, 0.02, tint=(0.03, 0.05, 0.12))
    prof = [(0, 0.05), (0.62, 0.05), (0.66, 0.0), (0.72, 0.0), (0.76, 0.05), (0.96, 0.30), (1.05, 0.55), (1.055, 0.585), (1.03, 0.60), (1.0, 0.585), (0.92, 0.36), (0.74, 0.16), (0.5, 0.11), (0, 0.10)]
    lathe("bowl", prof, glaze, 160)
    dough = bumpy(mat("kibble", (0.30, 0.145, 0.06), 0.8), 30, 0.6, 9, 0.02, tint=(0.13, 0.055, 0.022))
    r = random.Random(8)
    def bit(x, y, z):
        bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=10, major_radius=0.062, minor_radius=0.036, location=(x, y, z), rotation=(r.uniform(-.7, .7), r.uniform(-.7, .7), r.random() * 6))
        o = bpy.context.object
        o.scale = (1, r.uniform(0.75, 1.0), 0.95)
        o.data.materials.append(dough)
        bpy.ops.object.shade_smooth()
    for layer in range(4):
        rad = (0.62, 0.74, 0.80, 0.55)[layer]
        for _ in range((55, 75, 80, 26)[layer]):
            a, d = r.uniform(0, 6.283), rad * math.sqrt(r.random())
            bit(d * math.cos(a), d * math.sin(a), 0.17 + layer * 0.075 + r.uniform(0, 0.03) + 0.05 * (1 - d))
    for x, y in ((1.35, -0.55), (1.62, -0.30), (-1.30, -0.72), (1.22, -0.86), (-1.72, -0.35), (0.35, -1.36)):
        bit(x, y, 0.04)
    stage(0)
    camera((0.1, -5.6, 2.7), (0.06, -0.05, 0.22), 74, 4)


SCENES = {"locket": locket, "mirror": mirror, "cookies": cookies, "perfume": perfume, "bible": bible, "keys": keys, "bowl": bowl}
NOTES = {"cacao": (0.30, 0.10, 0.03), "patchouli": (0.33, 0.22, 0.05), "amande": (0.95, 0.80, 0.55), "vanille": (0.95, 0.62, 0.18), "rose": (0.45, 0.02, 0.10),
         "encens": (0.62, 0.52, 0.45), "santal": (0.85, 0.42, 0.20), "cedre": (0.55, 0.30, 0.12), "glycine": (0.52, 0.36, 0.90), "pluie": (0.42, 0.66, 0.90), "papier": (0.88, 0.78, 0.52), "peau": (0.95, 0.60, 0.48)}

if WHAT == "notes":
    for k, col in NOTES.items():
        reset(); bottle(col, False); stage(0)
        area((0.6, 2.6, 0.9), (0, 0, 0.6), 1.0, 120 if MOOD == "night" else 40, (1, 0.9, 0.8))
        s = bpy.context.scene
        s.render.resolution_x, s.render.resolution_y = WIDTH, int(WIDTH * 1.5)
        camera((0, -6.4, 1.35), (0, 0, 1.0), 92, 8)
        s.render.filepath = f"{ROOT}/renders/note-{k}-{MOOD}.png"
        bpy.ops.render.render(write_still=True)
else:
    for k in (SCENES if WHAT == "all" else [WHAT]):
        reset(); random.seed(4); SCENES[k]()
        bpy.context.scene.render.filepath = f"{ROOT}/renders/{k}-{MOOD}.png"
        bpy.ops.render.render(write_still=True)
        print("DONE", k)
