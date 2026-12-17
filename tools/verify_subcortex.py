"""Verify shipped deep-anatomy assets. Run: python3 tools/verify_subcortex.py"""
import gzip
import hashlib
import json
import math
from pathlib import Path

assets = Path(__file__).resolve().parent.parent / "assets"
meta = json.loads((assets / "subcortex.json").read_text())
raw = (assets / meta["file"]).read_bytes()
assert hashlib.sha256(raw).hexdigest() == meta["sha256"]
meshes = json.loads(gzip.decompress(raw))
assert meta["voxelSizeMm"] == [1, 1, 1]
assert meta["coordinateSystem"] == "FreeSurfer surface RAS (vox2ras_tkr)"
assert len(meshes) == len(meta["structures"]) == 24
assert len({m["id"] for m in meshes}) == 24
by_id = {m["id"]: m for m in meshes}
labels = []
for region in meta["structures"]:
    mesh = by_id[region["id"]]
    assert len(mesh["positions"]) == region["vertices"] * 3
    assert len(mesh["indices"]) == region["triangles"] * 3
    assert min(mesh["indices"]) >= 0 and max(mesh["indices"]) < region["vertices"]
    assert all(math.isfinite(x) for x in mesh["positions"])
    assert region["volumeMm3"] > 0
    for axis in range(3):
        points = mesh["positions"][axis::3]
        assert abs(min(points) - region["bounds"][0][axis]) < 0.002
        assert abs(max(points) - region["bounds"][1][axis]) < 0.002
    if region["hemisphere"] == "left":
        assert region["center"][0] < 0
    elif region["hemisphere"] == "right":
        assert region["center"][0] > 0
    labels.extend(region["asegLabels"])
assert len(labels) == len(set(labels)), "Overlapping source labels"
assert {10,49,11,50,12,51,13,52,17,53,18,54,26,58}.issubset(labels)
print("PASS: 24 meshes, hashes, coordinate convention, 1 mm source, bounds, laterality, indices, and distinct segmentation labels.")
