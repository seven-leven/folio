"""Packs a drawn scene's model and pictures into one file: <scene folder> <out.pack> <pictures list>

The folder holds model.json + model.bin (triangles by material: position and normal floats) and tex/.
The pack is a uint32 (header length), a JSON header, then the files. The model is welded, stored as
16-bit positions and 8-bit normals, and gzipped, with any drawn edges; pictures become WebP (name:2400 keeps up to
2400 px). public/assets/js/scenes/kit/pack.js reads it.
"""
import gzip, io, json, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

src, out, names = sys.argv[1], sys.argv[2], open(sys.argv[3]).read().split()
man = json.load(open(f"{src}/model.json"))
raw = np.fromfile(f"{src}/model.bin", "float32")
S = 2000 if max(abs(raw[p["at"]:p["at"] + p["tris"] * 9]).max() for p in man["parts"].values()) < 16 else 800
files, blobs, at, body, parts = {}, [], 0, b"", {}
for k, p in man["parts"].items():
    n = p["tris"] * 9
    P = np.round(raw[p["at"]:p["at"] + n] * S).astype("<i2").reshape(-1, 3)
    N = np.round(raw[p["at"] + n:p["at"] + 2 * n] * 127).astype("i1").reshape(-1, 3)
    # one number per corner: position and normal side by side, so finding equal corners is one quick sort
    key = np.zeros((len(P), 2), "<i8"); key[:, 0] = (P.astype("i8") + 32768) @ [1 << 32, 1 << 16, 1]; key[:, 1] = (N.astype("i8") + 128) @ [1 << 16, 1 << 8, 1]
    order = np.lexsort((key[:, 1], key[:, 0])); new = np.r_[True, (np.diff(key[order], axis=0) != 0).any(1)]
    inv = np.empty(len(P), "<u4"); inv[order] = np.cumsum(new) - 1
    V = np.concatenate([P, N.astype("<i2")], 1)[order[new]]
    parts[k] = {"at": len(body), "verts": len(V), "index": p["tris"] * 3}
    for a in (inv.astype("<u4").tobytes(), V[:, :3].astype("<i2").tobytes(), V[:, 3:].astype("i1").tobytes()):
        body += a + b"\0" * (-len(a) % 4)
lines = {}
for k, l in man.get("lines", {}).items():  # drawn edges: two points a segment
    lines[k] = {"at": len(body), "segs": l["segs"]}
    b = np.round(raw[l["at"]:l["at"] + l["segs"] * 6] * S).astype("<i2").tobytes(); body += b + b"\0" * (-len(b) % 4)
def add(name, b):
    global at
    files[name] = [at, len(b)]; blobs.append(b); at += len(b)
add("model", gzip.compress(body, 9, mtime=0))
def picture(f):
    f, _, most = f.partition(":"); im = Image.open(f"{src}/tex/{f}"); photo = f.endswith(".jpg"); most = int(most or (1448 if photo else 1300)); im.thumbnail((most, most))
    b = io.BytesIO(); im.convert("RGB" if im.mode == "RGB" else "RGBA").save(b, "webp", quality=74 if photo else 80, method=4); return f.rsplit(".", 1)[0], b.getvalue()
with ThreadPoolExecutor(8) as pool:
    for f in pool.map(picture, names): add(*f)
head = {"scale": S, "parts": parts, "files": files, **{k: v for k, v in man.items() if k not in ("parts", "lines")}, **({"lines": lines} if lines else {})}
if os.path.exists(f"{src}/sprites.json"): head["sprites"] = json.load(open(f"{src}/sprites.json"))
h = json.dumps(head, separators=(",", ":")).encode()
open(out, "wb").write(struct.pack("<I", len(h)) + h + b"".join(blobs))
print({k: (v["verts"], v["index"] // 3) for k, v in parts.items()}, "model", files["model"][1], "total", 4 + len(h) + at)
