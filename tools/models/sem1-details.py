"""Finishes the Semester 1 reading nook as its drawings show it: the door open, books on the shelves, a garden outside.

The books follow the watercolour: uneven rows, some leaning,
some lying flat, about 70% full. Run after web-model.py (npm run model -- sem1 …); running it again replaces
everything it added except the door, and the layout is always the same (SEED).

  blender -b --python tools/models/sem1-details.py -- public/assets/projects/sem1/model.glb

The shelves run round the inside of the 2.4 m box, open at the front right. Two rows of posts stand on them, so the
books go in the bays between posts. Sizes in metres; Blender's z is up.
"""
import math
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

SEED = 11
FILL = 0.7  # how much of each shelf is taken
PATH = sys.argv[sys.argv.index("--") + 1]
SHELVES = [0.375, 0.705, 1.035, 1.365, 1.695]
TOP = 2.025  # the top shelf runs all the way round, over the door as well
FAN = Vector((-0.17, -0.99, 1.035))  # a small desk fan on the third shelf, by the door
CLEAR = 0.29  # headroom under the next shelf
BACK = 1.125  # a book's back edge, from the middle of the nook
COVERS = {  # sampled from the watercolour's books
    "Book red": "#a62b2f",
    "Book teal": "#23808a",
    "Book green": "#2f5648",
    "Book blue": "#2b62a6",
    "Book charcoal": "#33363c",
    "Book ochre": "#cf9a34",
}
rnd = random.Random(SEED)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=PATH)
model = [o for o in bpy.data.objects if o.type == "MESH"]
for o in [o for o in model if o.name.startswith(("Books", "Context garden"))]:
    bpy.data.objects.remove(o)
nook = next(o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith(("Context", "Page", "Fan")))


def material(name, colour):
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    rgb = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*[c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb], 1)
    p.inputs["Roughness"].default_value = 0.85
    return m


# The posts' centres, from the aluminium's own vertices
alu = {i for i, m in enumerate(nook.data.materials) if m.name.startswith("Aluminum")}
points = {
    tuple(round(c, 2) for c in (nook.matrix_world @ nook.data.vertices[v].co)[:2])
    for p in nook.data.polygons
    if p.material_index in alu
    for v in p.vertices
}
posts = []
for x, y in sorted(points):
    near = next((q for q in posts if math.hypot(q[0] - x, q[1] - y) < 0.06), None)
    if near is None:
        posts.append((x, y))

verts, faces, mats = [], [], []
names = [*COVERS, "Book pages", "Book print"]


def box(size, at, place, mat):
    n = len(verts)
    for x in (0, size[0]):
        for y in (0, size[1]):
            for z in (0, size[2]):
                verts.append(place @ Vector((at[0] + x, at[1] + y, at[2] + z)))
    faces.extend(tuple(n + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)))
    mats.extend([names.index(mat)] * 6)


def book(place, thick, deep, tall, cover):
    """x: thickness, y: from the spine back to the page edges, z: height"""
    c = 0.003
    box((c, deep, tall), (0, 0, 0), place, cover)
    box((c, deep, tall), (thick - c, 0, 0), place, cover)
    box((thick - 2 * c, c, tall), (c, 0, 0), place, cover)
    box((thick - 2 * c, deep - 2 * c - 0.004, tall - 0.008), (c, c, 0.004), place, "Book pages")


def new_book():
    kind = rnd.random()
    tall = rnd.uniform(0.17, 0.2) if kind < 0.45 else rnd.uniform(0.21, 0.24) if kind < 0.85 else rnd.uniform(0.25, 0.275)
    return rnd.uniform(0.016, 0.046), min(0.185, tall * rnd.uniform(0.66, 0.76)), tall


# Each side of the nook: which way a book's spine faces (inwards), and how far along the shelf runs
SIDES = [(0, -1.0, 1.0), (90, -1.0, 1.0), (-90, -1.0, 1.0), (180, 0.05, 1.0)]
ROUND = [*SIDES[:3], (180, -1.0, 1.0)]
count, filled, length = 0, 0.0, 0.0
for z in [*SHELVES, TOP]:
    for turn, lo, hi in ROUND if z == TOP else SIDES:
        side = Matrix.Rotation(math.radians(turn), 4, "Z")
        # Posts on this side, as places along the shelf
        local = [side.inverted() @ Vector((x, y, 0)) for x, y in posts]
        stops = sorted(p.x for p in local if p.y > 0.88)
        edges = [lo, *[s for s in stops if lo < s < hi], hi]
        bays = [(a + 0.035, b - 0.035) for a, b in zip(edges, edges[1:]) if b - a > 0.2]
        for a, b in bays:
            if abs(z - FAN.z) < 0.01 and turn == 180:
                a += 0.24  # the fan's place
            used, x, last = 0.0, a + rnd.choice([0, 0, rnd.uniform(0.03, 0.15)]), None
            quota = (b - a) * rnd.uniform(FILL - 0.25, FILL + 0.05)  # the last row runs a little over
            while used < quota and x < b - 0.03:
                start = x
                if used > 0 and rnd.random() < 0.3 and b - x > 0.2:  # a short pile lying flat
                    h, widest = z, 0
                    for _ in range(rnd.choice([1, 2, 3, 3, 4])):
                        thick, deep, tall = new_book()
                        if x + tall > b or h + thick > z + CLEAR:
                            break
                        cover = rnd.choice([c for c in COVERS if c != last])
                        # on its side: height runs along the shelf, thickness up; the spine still faces in
                        lie = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
                        skew = Matrix.Rotation(math.radians(rnd.uniform(-4, 4)), 4, "Z")
                        book(side @ Matrix.Translation((x, BACK - deep, h)) @ skew @ lie, thick, deep, tall, cover)
                        h += thick + 0.0005
                        widest, last = max(widest, tall), cover
                        count += 1
                    x += widest + 0.012
                else:  # a row standing up, its last book sometimes leaning back on it
                    height = 0
                    for _ in range(rnd.randint(5, 13)):
                        thick, deep, tall = new_book()
                        if x + thick > b:
                            break
                        cover = rnd.choice([c for c in COVERS if c != last])
                        book(side @ Matrix.Translation((x, BACK - deep - rnd.uniform(0, 0.012), z)), thick, deep, tall, cover)
                        x += thick + 0.001
                        last, height = cover, tall
                        count += 1
                    if height and rnd.random() < 0.6:
                        thick, deep, tall = new_book()
                        lean = math.radians(rnd.uniform(11, 22))
                        foot = x + min(height, tall * math.cos(lean)) * math.tan(lean)
                        if foot + thick / math.cos(lean) < b:
                            cover = rnd.choice([c for c in COVERS if c != last])
                            tip = Matrix.Rotation(-lean, 4, "Y")
                            book(side @ Matrix.Translation((foot, BACK - deep, z)) @ tip, thick, deep, tall, cover)
                            x = foot + thick / math.cos(lean)
                            count += 1
                used += x - start
                x += rnd.choice([0.004, rnd.uniform(0.03, 0.12)])
            filled += used
            length += b - a



def finish(name, verts, faces, mats, colours):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for n, colour in colours.items():
        me.materials.append(material(n, colour))
    for p, m in zip(me.polygons, mats):
        p.material_index = m
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent()
    bpy.ops.object.mode_set(mode="OBJECT")


# --- LED strips under each shelf's inner edge, lighting the spines (detail B, the axonometric)
cherry = {i for i, m in enumerate(nook.data.materials) if m.name.startswith("Wood Cherry")}
at_shelf = lambda c: c.y > 0.8 and abs(c.x) < 0.7 and any(abs(c.z - z) < 0.03 for z in SHELVES)
ring = [c.y for p in nook.data.polygons if p.material_index in cherry for c in [nook.matrix_world @ nook.data.vertices[v].co for v in p.vertices] if at_shelf(c)]
EDGE = min(ring)
names.append("LED strip")
names.append("Shelf over door")
box((0.88, 0.262, 0.02), (0.03, -1.2, TOP - 0.02), Matrix(), "Shelf over door")
for z in [*SHELVES, TOP]:
    for turn, lo, hi in ROUND if z == TOP else SIDES:
        side = Matrix.Rotation(math.radians(turn), 4, "Z")
        box((min(hi, EDGE) - max(lo, -EDGE), 0.014, 0.007), (max(lo, -EDGE), EDGE + 0.004, z - 0.029), side, "LED strip")
print(f"LED strips at {EDGE:.3f} m from the middle")

# --- On the stool: a few books, and one left open on top for whoever comes in
# The stool itself moves from the corner to just inside the door
OLD, SEAT = Vector((-0.615, -0.375, 0.531)), Vector((0.44, -0.715, 0.531))
bm = bmesh.new()
bm.from_mesh(nook.data)
stool = [
    f
    for f in bm.faces
    if not nook.data.materials[f.material_index].name.startswith(("Color", "Translucent", "Wood Floor", "Aluminum"))
    and all((nook.matrix_world @ v.co - OLD).to_2d().length < 0.21 and 0.03 < (nook.matrix_world @ v.co).z < 0.56 for v in f.verts)
]
if stool:
    bmesh.ops.split(bm, geom=stool)
    stool = [
        f
        for f in bm.faces
        if not nook.data.materials[f.material_index].name.startswith(("Color", "Translucent", "Wood Floor", "Aluminum"))
        and all((nook.matrix_world @ v.co - OLD).to_2d().length < 0.21 and 0.03 < (nook.matrix_world @ v.co).z < 0.56 for v in f.verts)
    ]
    shift = nook.matrix_world.inverted().to_3x3() @ (SEAT - OLD)
    for v in {v for f in stool for v in f.verts}:
        v.co += shift
    bm.to_mesh(nook.data)
    print("STOOL", len(stool), "faces moved")
bm.free()
h = SEAT.z
for thick, deep, tall, cover, skew in ((0.036, 0.165, 0.225, "Book green", 14), (0.026, 0.15, 0.205, "Book red", -9), (0.031, 0.145, 0.2, "Book ochre", 24)):
    lie = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
    turn = Matrix.Translation((SEAT.x, SEAT.y, h)) @ Matrix.Rotation(math.radians(skew), 4, "Z") @ Matrix.Translation((-tall / 2, -deep / 2, 0))
    book(turn @ lie, thick, deep, tall, cover)
    h += thick + 0.0005
W, L = 0.138, 0.2  # one page of the open book
# It faces whoever comes in: x runs across the spread, y up the page
spread = Matrix.Translation((SEAT.x, SEAT.y, h)) @ Matrix.Rotation(math.radians(-7), 4, "Z")


def arch(u):
    """How high the open pages stand, from the spine (0) to the edge (1)"""
    return 0.007 + 0.021 * math.sin(math.pi * min(1, 0.12 + u * 0.88)) ** 0.8 * (1 - 0.35 * u)


def sheet(line, y0, y1, mat, place):
    n = len(verts)
    for x, z in line:
        verts.extend((place @ Vector((x, y0, z)), place @ Vector((x, y1, z))))
    for i in range(len(line) - 1):
        faces.append((n + 2 * i, n + 2 * i + 2, n + 2 * i + 3, n + 2 * i + 1))
        mats.append(names.index(mat))


for side_ in (-1, 1):
    box((W + 0.007, L + 0.012, 0.004), (0 if side_ > 0 else -W - 0.007, -L / 2 - 0.006, 0), spread, "Book blue")
    steps = [i / 9 for i in range(10)]
    top = [(side_ * u * W, arch(u)) for u in steps]
    sheet(top, -L / 2, L / 2, "Book pages", spread)
    for y in (-L / 2, L / 2):  # the thickness of the pages, at the head, the foot and the fore-edge
        n = len(verts)
        for x, z in top:
            verts.extend((spread @ Vector((x, y, 0.004)), spread @ Vector((x, y, z))))
        for i in range(9):
            faces.append((n + 2 * i, n + 2 * i + 2, n + 2 * i + 3, n + 2 * i + 1))
            mats.append(names.index("Book pages"))
    box((0.001, L, arch(1) - 0.004), (side_ * W - (0.001 if side_ > 0 else 0), -L / 2, 0.004), spread, "Book pages")
    # lines of print; the right-hand page starts a chapter lower down
    first = 0.074 if side_ < 0 else 0.03
    for k in range(20):
        y = first - k * 0.0085
        if y < -0.08:
            break
        end = 0.9 if k % 5 != 4 else 0.55
        sheet([(side_ * W * u if side_ > 0 else -W * (1 - u + 0.02), arch(u if side_ > 0 else 1 - u + 0.02) + 0.0012) for u in [0.14 + (end - 0.14) * i / 6 for i in range(7)]], y, y + 0.0028, "Book print", spread)
sheet([(W * u, arch(u) + 0.0012) for u in (0.3, 0.45, 0.6, 0.75)], 0.056, 0.064, "Book print", spread)  # the chapter's title
# A ribbon down the spine
sheet([(-0.004, arch(0) + 0.002), (0.004, arch(0) + 0.002)], -L / 2 - 0.045, L / 2 - 0.01, "Book red", spread)
# --- Lived in: piles and strays on the floor, a book left face down, a mug of tea, loose sketches and a pencil
home = random.Random(5)
FLOOR = 0.007
LIE = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
LIVED = {"Mug": "#d9694a", "Tea": "#7b4a28", "Pencil": "#e0a92f", "Sketch line": "#5d6f8f"}
names.extend(LIVED)


def lay(x, y, z, turn, size=None, cover=None):
    """One book flat on its side, its middle at x, y; returns the height of its top"""
    thick, deep, tall = size or (home.uniform(0.018, 0.04), home.uniform(0.135, 0.17), home.uniform(0.18, 0.24))
    at = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Translation((-tall / 2, -deep / 2, 0))
    book(at @ LIE, thick, deep, tall, cover or home.choice(list(COVERS)))
    return z + thick + 0.0005


def pile(x, y, count, turn):
    z, last = FLOOR, None
    for _ in range(count):
        last = home.choice([c for c in COVERS if c != last])
        z = lay(x + home.uniform(-0.012, 0.012), y + home.uniform(-0.012, 0.012), z, turn + home.uniform(-16, 16), cover=last)
    return z


def turned(rings, place, mat, n=16, lid=False):
    """A round thing: rings of (radius, height)"""
    base = len(verts)
    for r, z in rings:
        verts.extend(place @ Vector((r * math.cos(k * math.tau / n), r * math.sin(k * math.tau / n), z)) for k in range(n))
    for i in range(len(rings) - 1):
        for k in range(n):
            faces.append((base + i * n + k, base + i * n + (k + 1) % n, base + (i + 1) * n + (k + 1) % n, base + (i + 1) * n + k))
            mats.append(names.index(mat))
    if lid:
        faces.append(tuple(base + k for k in range(n)))
        mats.append(names.index(mat))


pile(-0.7, -0.66, 6, 20)
pile(-0.69, 0.69, 9, -38)
top = pile(0.71, 0.7, 5, 40)
pile(-0.4, -0.75, 2, -12)
lay(-0.8, -0.3, FLOOR, 78)
lay(0.79, 0.22, FLOOR, 96)
# one slid off the tall pile and leans on it
book(Matrix.Translation((-0.5, 0.78, FLOOR)) @ Matrix.Rotation(math.radians(-38), 4, "Z") @ Matrix.Rotation(math.radians(-58), 4, "Y"), 0.024, 0.15, 0.205, "Book ochre")
# the mug, on the back pile, still full
names.append("Fan body")
stand = Matrix.Translation(FAN)
turned([(0.05, 0.0), (0.05, 0.008), (0.042, 0.016), (0.009, 0.02), (0.008, 0.085)], stand, "Fan body", 18)
mug = Matrix.Translation((0.7, 0.69, top))
turned([(0.0, 0.002), (0.036, 0.0), (0.041, 0.012), (0.042, 0.088), (0.037, 0.088), (0.036, 0.012)], mug, "Mug")
turned([(0.0365, 0.074), (0.001, 0.0741)], mug, "Tea")
for k in range(7):
    a = math.radians(-80 + 160 * k / 6)
    box((0.012, 0.01, 0.014), (0.036 + 0.03 * math.cos(a), -0.005, 0.038 + 0.028 * math.sin(a)), mug @ Matrix.Rotation(math.radians(200), 4, "Z"), "Mug")
# face down by the bean bag, to keep the page
tent = Matrix.Translation((0.76, -0.33, FLOOR)) @ Matrix.Rotation(math.radians(62), 4, "Z")
for way in (1, -1):
    slope = tent @ Matrix.Translation((0, 0, 0.062)) @ Matrix.Rotation(math.radians(24 if way > 0 else 156), 4, "Y")
    box((0.135, 0.2, 0.003), (0, -0.1, 0 if way > 0 else -0.003), slope, "Book teal")
    box((0.129, 0.192, 0.011), (0.002, -0.096, -0.0115 if way > 0 else 0.0005), slope, "Book pages")
# sketches of the nook, and the pencil that drew them
for x, y, turn in ((-0.22, -0.66, 12), (-0.07, -0.73, -21), (-0.63, -0.12, 70)):
    page_at = Matrix.Translation((x, y, FLOOR + home.uniform(0, 0.002))) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    box((0.148, 0.21, 0.0012), (-0.074, -0.105, 0), page_at, "Book pages")
    corners = [(-0.04, -0.05), (0.035, -0.05), (0.035, 0.04), (-0.04, 0.055)]
    strokes = list(zip(corners, corners[1:] + corners[:1])) + [((-0.04, t), (0.035, t + 0.018)) for t in (-0.028, -0.006, 0.016)]
    for (ax, ay), (bx, by) in strokes:
        run = math.hypot(bx - ax, by - ay)
        box((run, 0.0022, 0.0006), (0, -0.0011, 0.0013), page_at @ Matrix.Translation((ax, ay, 0)) @ Matrix.Rotation(math.atan2(by - ay, bx - ax), 4, "Z"), "Sketch line")
box((0.16, 0.007, 0.007), (0, 0, 0.002), Matrix.Translation((-0.2, -0.58, FLOOR)) @ Matrix.Rotation(math.radians(-28), 4, "Z"), "Pencil")

colours = {**LIVED, **COVERS, "Book pages": "#efe6d2", "Book print": "#7d7468", "LED strip": "#fff0cf", "Shelf over door": "#b8834a", "Fan body": "#e9e4d8"}
finish("Books", verts, faces, mats, {n: colours[n] for n in names})  # in the order the faces count them
xs = [max(abs(v[0]), abs(v[1])) for v in verts]
print(f"BOOKS {count} books, {filled / length:.0%} full, {len(faces) * 2} triangles, {len(posts)} posts, furthest out {max(xs):.3f} m, top {max(v[2] for v in verts):.3f} m")

# One loose page, flat, in the open book's own space: the viewer (scenes/sem1/life/soft.js) turns copies of it in the wind
old = bpy.data.objects.get("Page")
if old:
    bpy.data.objects.remove(old)
pm = bpy.data.meshes.new("Page")
pm.from_pydata([(0, -L / 2, 0), (W, -L / 2, 0), (W, L / 2, 0), (0, L / 2, 0)], [], [(0, 1, 2, 3)])
pm.materials.append(bpy.data.materials["Book pages"])
page = bpy.data.objects.new("Page", pm)
page.matrix_world = spread @ Matrix.Translation((0, 0, 0.007))
bpy.context.scene.collection.objects.link(page)

# The fan's head swings and its blades spin (scenes/sem1/life/soft.js), so each is an object of its own, turning on its origin
for name in ("Fan blades", "Fan head"):
    if name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[name])


def wheel(r, y, thick, n=26, sides=5):
    """A wire ring facing along y"""
    v = [((r + thick * math.cos(j * math.tau / sides)) * math.cos(k * math.tau / n), y + thick * math.sin(j * math.tau / sides), (r + thick * math.cos(j * math.tau / sides)) * math.sin(k * math.tau / n)) for k in range(n) for j in range(sides)]
    f = [(k * sides + j, k * sides + (j + 1) % sides, ((k + 1) % n) * sides + (j + 1) % sides, ((k + 1) % n) * sides + j) for k in range(n) for j in range(sides)]
    return v, f


def gather(*shapes):
    v, f = [], []
    for sv, sf in shapes:
        f += [tuple(len(v) + i for i in q) for q in sf]
        v += sv
    return v, f


def spoke(a, r0, r1, y0, y1, w):
    c, s_ = math.cos(a), math.sin(a)
    p = lambda r, y, o: (r * c - o * s_, y, r * s_ + o * c)
    return [p(r0, y0, -w), p(r0, y0, w), p(r1, y1, w), p(r1, y1, -w)], [(0, 1, 2, 3)]


def drum(r, y0, y1, n=14):
    v = [(r * math.cos(k * math.tau / n), y, r * math.sin(k * math.tau / n)) for y in (y0, y1) for k in range(n)]
    return v, [*[(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], tuple(range(n)), tuple(n + k for k in range(n))]


head_v, head_f = gather(
    wheel(0.08, 0.0, 0.0032), wheel(0.076, 0.026, 0.0022), wheel(0.045, 0.034, 0.0016), drum(0.014, 0.03, 0.037), drum(0.024, -0.05, -0.008),
    *[spoke(k * math.tau / 10, 0.012, 0.077, 0.036, 0.026, 0.0011) for k in range(10)],
)
blade_v, blade_f = [], []
for k in range(3):
    a0 = k * math.tau / 3
    ring_ = [(0.014, -0.3), (0.045, -0.42), (0.069, -0.2), (0.071, 0.25), (0.045, 0.42), (0.014, 0.3)]
    n = len(blade_v)
    blade_v += [(r * math.cos(a0 + a), 0.012 + 0.012 * a, r * math.sin(a0 + a)) for r, a in ring_]
    blade_f.append(tuple(n + i for i in range(6)))
made = {}
for name, v, f, mat in (("Fan head", head_v, head_f, material("Fan cage", "#d9d4c8")), ("Fan blades", blade_v, blade_f, material("Fan blade", "#d9694a"))):
    fm = bpy.data.meshes.new(name)
    fm.from_pydata(v, [], f)
    fm.materials.append(mat)
    made[name] = bpy.data.objects.new(name, fm)
    bpy.context.scene.collection.objects.link(made[name])
made["Fan head"].location = FAN + Vector((0, 0, 0.115))
made["Fan blades"].parent = made["Fan head"]

# --- The door: in the front wall beside the middle post, hinged on its right, opening outwards (floor plan, elevation E1)
LEFT, HINGE, HEAD, WALL = 0.05, 0.885, 2.07, -1.195
OPEN = 80
if "Context door" not in bpy.data.objects:
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = nook
    nook.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new()
    bm.from_mesh(nook.data)
    skins = {i for i, m in enumerate(nook.data.materials) if m.name.startswith(("Translucent Glass", "Wood Floor"))}
    skin = lambda f: f.material_index in skins and all(v.co.y < WALL for v in f.verts)
    for at, normal in (((LEFT, 0, 0), (1, 0, 0)), ((HINGE, 0, 0), (1, 0, 0)), ((0, 0, HEAD), (0, 0, 1))):
        front = [f for f in bm.faces if skin(f)]
        bmesh.ops.bisect_plane(bm, geom=[*front, *{e for f in front for e in f.edges}, *{v for f in front for v in f.verts}], plane_co=at, plane_no=normal, dist=1e-5)
    leaf = [f for f in bm.faces if skin(f) and LEFT < f.calc_center_median().x < HINGE and f.calc_center_median().z < HEAD]
    print("DOOR faces", len(leaf), "area", round(sum(f.calc_area() for f in leaf), 2))
    keep = set(leaf)
    door_bm = bm.copy()
    index = {f.index for f in leaf} if not bm.faces.index_update() else None
    index = {f.index for f in leaf}
    door_bm.faces.ensure_lookup_table()
    door_bm.faces.index_update()
    bmesh.ops.delete(door_bm, geom=[f for f in door_bm.faces if f.index not in index], context="FACES")
    bmesh.ops.delete(bm, geom=leaf, context="FACES")
    bm.to_mesh(nook.data)
    me = nook.data.copy()
    door_bm.to_mesh(me)
    me.name = "Context door"
    door = bpy.data.objects.new("Context door", me)
    bpy.context.scene.collection.objects.link(door)
    # its white frame: the leaf's, which swings, and the jamb's, which stays
    frame = material("Door frame", "#eceae4")
    turn = Matrix.Translation((HINGE, -1.215, 0)) @ Matrix.Rotation(math.radians(OPEN), 4, "Z") @ Matrix.Translation((-HINGE, 1.215, 0))
    me.transform(turn)
    v, f = [], []

    def bar(lo, hi, place=Matrix()):
        n = len(v)
        v.extend(place @ Vector((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2]))
        f.extend(tuple(n + i for i in q) for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)))

    t = 0.032
    for place, out in ((turn, 0), (Matrix(), t)):
        a, b, h = LEFT - out, HINGE + out, HEAD + out
        bar((a, -1.225, 0.004), (a + t, -1.19, h), place)
        bar((b - t, -1.225, 0.004), (b, -1.19, h), place)
        bar((a, -1.225, h - t), (b, -1.19, h), place)
    bar((LEFT, -1.225, 0.004), (HINGE, -1.19, 0.004 + t), turn)
    bar((LEFT + 0.055, -1.27, 0.92), (LEFT + 0.08, -1.245, 1.16), turn)  # the pull
    for z in (0.94, 1.14):
        bar((LEFT + 0.055, -1.26, z - 0.01), (LEFT + 0.08, -1.2, z + 0.01), turn)
    fm = bpy.data.meshes.new("Context door frame")
    fm.from_pydata(v, [], f)
    fm.materials.append(frame)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("Context door frame", fm))

# --- The garden ("Context": the viewer leaves it out of its framing) -----------------------------------------
GARDEN = {
    "Stone light": "#c9c4ba", "Stone dark": "#aaa59c", "Blade light": "#a5cf78", "Blade mid": "#84bb62", "Blade deep": "#69a552",
    "Petal white": "#fbf7ee", "Petal yellow": "#f2c53d", "Petal pink": "#e88aa6", "Petal blue": "#6f8fd6", "Flower eye": "#d98a2b",
    "Sandal sole": "#4a5a72", "Sandal strap": "#d9694a",
    "Bark": "#b0643c", "Bark dark": "#5a4433",
    "Leaf deep": "#1f6a3c", "Leaf mid": "#4c9a47", "Leaf light": "#94c56c", "Leaf pale": "#dbe3a2", "Leaf teal": "#2f8272",
}
kinds = list(GARDEN)
gv, gf, gm = [], [], []


def add(points, polys, mat):
    n = len(gv)
    gv.extend(Vector(p) for p in points)
    gf.extend(tuple(n + i for i in q) for q in polys)
    gm.extend([kinds.index(mat)] * len(polys))


# Stepping stones: up the garden to the door
stones = []
for x, y in [(0.46, -1.5), (0.33, -1.93), (0.4, -2.36), (0.17, -2.76), (0.02, -3.2), (0.16, -3.62), (-0.1, -4.02)]:
    big = rnd.uniform(0.18, 0.245)
    n, turn = rnd.randint(7, 9), rnd.uniform(0, 6.28)
    edge = [(x + big * rnd.uniform(0.86, 1.12) * math.cos(turn + k * math.tau / n) * 1.12, y + big * rnd.uniform(0.86, 1.1) * math.sin(turn + k * math.tau / n)) for k in range(n)]
    top = 0.04
    inner = [(x + (px - x) * 0.92, y + (py - y) * 0.92) for px, py in edge]
    add(
        [*[(*p, 0.003) for p in edge], *[(*p, top * 0.75) for p in edge], *[(*p, top) for p in inner]],
        [*[(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], *[(n + k, n + (k + 1) % n, 2 * n + (k + 1) % n, 2 * n + k) for k in range(n)], tuple(2 * n + k for k in range(n))],
        rnd.choice(["Stone light", "Stone light", "Stone dark"]),
    )
    stones.append((x, y, big))


# Sandals left on the first stone, toes to the door
for way in (-1, 1):
    at = Matrix.Translation((0.46 + way * 0.062, -1.5, 0.0405)) @ Matrix.Rotation(math.radians(-way * 5 - 4), 4, "Z")
    outline = []
    for k in range(18):
        a = k * math.tau / 18
        y = math.sin(a) * 0.122
        broad = 0.041 + 0.008 * math.sin(a) - 0.006 * math.cos(2 * a + 0.6)  # wider at the toes, in at the arch
        outline.append((math.cos(a) * broad, y))
    n = len(outline)
    add(
        [at @ Vector((*p, z)) for z in (0, 0.017) for p in outline],
        [*[(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], tuple(n + k for k in range(n))],
        "Sandal sole",
    )
    for out in (-1, 1):  # the thong's two straps, from between the toes back to the sides
        a, b, c = Vector((0, 0.072, 0.02)), Vector((out * 0.026, 0.035, 0.043)), Vector((out * 0.043, -0.012, 0.018))
        wide = Vector((0.0, 0.014, 0.004))
        add([at @ p for p in (a - wide * 0.4, a + wide * 0.4, b + wide, b - wide, c + wide, c - wide)], [(0, 1, 2, 3), (3, 2, 4, 5)], "Sandal strap")


TREE = Vector((-2.3, 0.55, 0))


def clear(x, y, pad=0.05):
    """Grass and flowers keep off the building, the stones and the door"""
    if max(abs(x), abs(y)) < 1.24 + pad or math.hypot(x, y) > 3.15:
        return False
    if any(math.hypot(x - a, y - b) < r + pad for a, b, r in stones):
        return False
    if math.hypot(x - TREE.x, y - TREE.y) < 0.26:
        return False
    return not (0.62 < x < 1.12 and -2.15 < y < -1.2)


def blade(x, y, tall, way, bend, mat, wide=0.011):
    side = Vector((-math.sin(way), math.cos(way), 0)) * wide
    lean = Vector((math.cos(way), math.sin(way), 0)) * bend
    foot, mid, tip = Vector((x, y, 0)), Vector((x, y, tall * 0.6)) + lean * 0.35, Vector((x, y, tall)) + lean
    add([foot - side, foot + side, mid + side * 0.8, mid - side * 0.8, tip], [(0, 1, 2, 3), (3, 2, 4)], mat)


def tuft(x, y, size=1.0):
    for _ in range(rnd.randint(5, 9)):
        way = rnd.uniform(0, math.tau)
        tall = rnd.uniform(0.09, 0.21) * size
        blade(x + rnd.uniform(-0.03, 0.03), y + rnd.uniform(-0.03, 0.03), tall, way, tall * rnd.uniform(0.25, 0.7), rnd.choice(kinds[2:5]))


def flower(x, y, petal):
    tall, r = rnd.uniform(0.09, 0.2), rnd.uniform(0.026, 0.04)
    way, bend = rnd.uniform(0, math.tau), rnd.uniform(0, 0.03)
    blade(x, y, tall, way, bend, "Blade mid", 0.005)
    c = Vector((x + math.cos(way) * bend, y + math.sin(way) * bend, tall))
    face = Matrix.Translation(c) @ Matrix.Rotation(rnd.uniform(0, 6.28), 4, "Z") @ Matrix.Rotation(rnd.uniform(0.1, 0.6), 4, "X")
    for k in range(5):
        a = k * math.tau / 5
        out, across = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        add([face @ p for p in (Vector((0, 0, 0)), out * r * 0.6 + across * r * 0.42, out * r * 1.1 + Vector((0, 0, r * 0.2)), out * r * 0.6 - across * r * 0.42)], [(0, 1, 2, 3)], petal)
    add([face @ Vector((math.cos(k * math.tau / 6) * r * 0.32, math.sin(k * math.tau / 6) * r * 0.32, 0.006)) for k in range(6)], [tuple(range(6))], "Flower eye")


flowers = tufts = 0
beds = [(-0.35, -2.2), (1.35, -2.55), (1.95, -0.9), (2.1, 0.9), (-2.0, -1.2), (-1.9, 0.9), (-1.1, -1.75), (0.9, 2.1), (-0.8, 2.0), (1.75, -1.75), (-1.0, -2.75)]
for i, (bx, by) in enumerate(beds):
    colours = rnd.sample(kinds[5:9], 2)
    for _ in range(rnd.randint(10, 19)):
        x, y = rnd.gauss(bx, 0.17), rnd.gauss(by, 0.15)
        if clear(x, y):
            flower(x, y, colours[0] if rnd.random() < 0.75 else colours[1])
            flowers += 1
    for _ in range(5):
        x, y = rnd.gauss(bx, 0.24), rnd.gauss(by, 0.2)
        if clear(x, y):
            tuft(x, y, 1.1)
            tufts += 1
while tufts < 230:
    x, y = rnd.uniform(-3.1, 3.1), rnd.uniform(-3.1, 3.1)
    if clear(x, y):
        tuft(x, y, rnd.uniform(0.6, 1.0))
        tufts += 1
# --- The watercolour's tree: a flared trunk that goes dark where it forks, and loose dabs of leaf
grow = random.Random(21)


def limb(points, thick, mat, n=9):
    """A bent, tapering branch through these points"""
    rings = []
    for i, p in enumerate(points):
        way = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        frame = way.to_track_quat("Z", "Y").to_matrix()
        r = thick[0] + (thick[1] - thick[0]) * i / (len(points) - 1)
        rings.append([p + frame @ Vector((r * math.cos(k * math.tau / n), r * math.sin(k * math.tau / n), 0)) for k in range(n)])
    add([v for ring_ in rings for v in ring_], [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)], mat)


def curve(a, b, c, steps=7):
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in [i / steps for i in range(steps + 1)]]


base, fork = TREE.copy(), TREE + Vector((0.07, 0.02, 1.02))
limb([base + Vector((0, 0, z)) + (fork - base) * 0 + Vector((0.05 * z, 0, 0)) for z in (0, 0.12, 0.3, 0.55)], (0.2, 0.115), "Bark", 12)
for k in range(5):  # roots
    a = k * math.tau / 5 + 0.4
    limb(curve(base + Vector((0.06 * math.cos(a), 0.06 * math.sin(a), 0.26)), base + Vector((0.17 * math.cos(a), 0.17 * math.sin(a), 0.07)), base + Vector((0.31 * math.cos(a), 0.31 * math.sin(a), -0.01)), 5), (0.075, 0.018), "Bark", 7)
limb([base + Vector((0.05 * z, 0, z)) for z in (0.5, 0.75, 1.05)], (0.118, 0.09), "Bark dark", 12)
tips = []
for a, out, up in ((10, 0.62, 1.95), (75, 0.6, 2.25), (140, 0.66, 1.9), (205, 0.58, 2.2), (262, 0.66, 1.98), (322, 0.6, 2.35), (40, 0.12, 2.6)):
    a = math.radians(a + grow.uniform(-10, 10))
    tip = TREE + Vector((out * math.cos(a), out * math.sin(a), up))
    mid = fork + Vector((out * 0.22 * math.cos(a), out * 0.22 * math.sin(a), (up - 1.0) * 0.62))
    path_ = curve(fork + Vector((0, 0, -0.1)), mid, tip)
    limb(path_, (0.058, 0.014), "Bark dark")
    tips.append((tip, 1.0))
    for _ in range(3):
        start = path_[grow.randint(3, 6)]
        b = a + grow.uniform(-1.3, 1.3)
        end = start + Vector((0.42 * math.cos(b), 0.42 * math.sin(b), grow.uniform(0.02, 0.36)))
        limb(curve(start, (start + end) / 2 + Vector((0, 0, 0.09)), end, 5), (0.022, 0.006), "Bark dark", 6)
        tips.append((end, 0.8))
leaves = 0


def leaf(at, way, size, mat):
    """One dab of the brush: a pointed oval, a little cupped"""
    global leaves
    frame = Matrix.Translation(at) @ way.to_track_quat("Y", "Z").to_matrix().to_4x4() @ Matrix.Rotation(grow.uniform(-1.2, 1.2), 4, "Y")
    w = size * grow.uniform(0.24, 0.36)
    add([frame @ Vector(p) for p in ((0, 0, 0), (w, size * 0.35, size * 0.06), (w * 0.8, size * 0.68, size * 0.05), (0, size, 0), (-w * 0.8, size * 0.68, size * 0.05), (-w, size * 0.35, size * 0.06))], [(0, 1, 2, 3), (0, 3, 4, 5)], mat)
    leaves += 1


for tip, much in tips:
    for _ in range(int(34 * much)):
        off = Vector((grow.gauss(0, 1), grow.gauss(0, 1), grow.gauss(0, 0.8))) * 0.17
        at = tip + off
        way = (at - (TREE + Vector((0, 0, 1.6)))).normalized() + Vector((grow.uniform(-0.7, 0.7), grow.uniform(-0.7, 0.7), grow.uniform(-0.9, 0.3)))
        # deep inside, mid through the crown, light and yellow where the sun finds the top
        sun_ = (at.z - 2.1) * 0.8 + off.length * 1.2 + grow.uniform(-0.4, 0.4)
        mat = "Leaf deep" if sun_ < -0.05 else "Leaf mid" if sun_ < 0.32 else "Leaf light" if sun_ < 0.66 else "Leaf pale"
        if grow.random() < 0.13:
            mat = "Leaf teal"
        leaf(at, way.normalized(), grow.uniform(0.09, 0.19), mat)
for _ in range(46):  # a few come loose round the edge
    a, r = grow.uniform(0, math.tau), grow.uniform(0.85, 1.25)
    at = TREE + Vector((r * math.cos(a), r * math.sin(a), grow.uniform(1.6, 2.95)))
    leaf(at, Vector((math.cos(a), math.sin(a), grow.uniform(-0.6, 0.6))).normalized(), grow.uniform(0.08, 0.14), grow.choice(["Leaf light", "Leaf pale", "Leaf mid"]))
for _ in range(9):  # and some have landed
    a, r = grow.uniform(0, math.tau), grow.uniform(0.35, 1.0)
    x, y = TREE.x + r * math.cos(a), TREE.y + r * math.sin(a)
    if clear(x, y):
        leaf(Vector((x, y, 0.012)), Vector((math.cos(a * 3), math.sin(a * 3), 0.02)).normalized(), 0.1, "Leaf light")
for k in range(9):  # the bush at its foot
    tuft(TREE.x + 0.42 + grow.uniform(-0.12, 0.12), TREE.y - 0.32 + grow.uniform(-0.1, 0.1), 1.7)
print("TREE", leaves, "leaves", len(tips), "twigs")
finish("Context garden", gv, gf, gm, GARDEN)
print("GARDEN", len(stones), "stones", flowers, "flowers", tufts, "tufts", len(gf), "faces")

bpy.ops.export_scene.gltf(
    filepath=PATH,
    export_format="GLB",
    export_image_format="WEBP",
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_animations=False,
)
