"""Packs Semester 6's building for scenes/sem6/design/model.js: python tools/scenes/pack-house.py <working folder> <scene.pack>

The folder holds model.json (parts, people, lamps, plants), model.bin (for each part: int16 corners, then uint32
triangles) and walk.json (the measured walk). Corners are stored in columns as the step from the one before, triangles
the same way, with each number's bytes kept apart: neighbours are alike, so it all zips to a fifth of its size.
"""
import gzip, json, struct, sys
import numpy as np

folder, out = sys.argv[1:]
head = json.load(open(f"{folder}/model.json"))
walk = json.load(open(f"{folder}/walk.json"))
raw = open(f"{folder}/model.bin", "rb").read()
blob, parts = b"", {}
step = lambda a: np.diff(a, axis=0, prepend=np.zeros((1, *a.shape[1:]), a.dtype))
split = lambda a, kind, n: np.ascontiguousarray(a.astype(kind)).view("u1").reshape(-1, n).T.tobytes()
for name, p in head["parts"].items():
    at = p["at"] + (p["verts"] * 6 + 3) // 4 * 4
    corners = np.frombuffer(raw, "<i2", p["verts"] * 3, p["at"]).reshape(-1, 3)
    tri = np.frombuffer(raw, "<u4", p["index"], at).reshape(-1, 3).astype("<i4")
    first = tri.argmin(1)[:, None]  # start each triangle at its lowest corner (its winding stays), then sort them
    tri = np.take_along_axis(tri, (first + np.arange(3)) % 3, 1)
    tri = tri[np.lexsort(tri.T[::-1])]
    parts[name] = [len(blob), p["verts"], len(tri), p["scale"]]
    blob += split(step(corners).T, "<i2", 2)
    blob += split(np.stack([step(tri[:, 0]), tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]]), "<i4", 4)
head["parts"] = parts
text = json.dumps({"head": head, "walk": walk}, separators=(",", ":")).encode()
open(out, "wb").write(gzip.compress(struct.pack("<I", len(text)) + text + blob, 9, mtime=0))
