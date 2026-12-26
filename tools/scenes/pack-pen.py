"""Packs Semester 2's model for scenes/sem2/design/model.js: python tools/scenes/pack-pen.py <working folder> <scene.pack>

The folder holds model.json ({part: [first corner, corners]}) and model.bin: nine floats a corner, being position,
normal, the pen strokes' own coordinate along and across the piece, and the piece's number. Only the parts the scene
draws are kept. Corners that match are stored once, in columns, and gzipped.
"""
import gzip, json, struct, sys
import numpy as np

folder, out = sys.argv[1:]
KEEP = ["frame", "pier", "slab", "upper", "pod"]
SCALE = 2000  # half a millimetre
index = json.load(open(f"{folder}/model.json"))
corners = np.fromfile(f"{folder}/model.bin", "<f4").reshape(-1, 9)
parts, blob = {}, b""
delta = lambda a: np.diff(a, axis=0, prepend=np.zeros((1, *a.shape[1:]), a.dtype))  # neighbours are alike: smaller zipped
for name in KEEP:
    at, count = index[name]
    c = corners[at : at + count]
    whole = np.rint(np.concatenate([c[:, :3] * SCALE, c[:, 3:6] * 127, c[:, 6:8] * SCALE, c[:, 8:9]], 1)).astype("<i4")
    assert abs(whole).max() < 32768, name
    seen, first, back = np.unique(whole, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)  # keep the order they are first used in
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order))
    verts, tri = seen[order].astype("<i2"), rank[back.ravel()].astype("<i4")
    parts[name] = [len(blob), len(tri), len(verts)]
    blob += delta(tri).tobytes() + delta(verts).T.tobytes()
    if len(blob) % 4:
        blob += b"\0\0"
head = json.dumps({"scale": SCALE, "parts": parts}).encode()
head += b" " * (-len(head) % 4)
open(out, "wb").write(gzip.compress(struct.pack("<I", len(head)) + head + blob, 9, mtime=0))
