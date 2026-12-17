"""Check converted browser MRI volumes against the supplied NRRD voxels.

Run: uv run --with pynrrd --with numpy python tools/verify_spl_volumes.py
"""
import gzip
import hashlib
import json
from pathlib import Path
import struct

import nrrd
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
VOLUME_DIR = ROOT / "assets" / "spl" / "volumes"
manifest = json.loads((VOLUME_DIR / "volumes.json").read_text())
assert len(manifest["volumes"]) == 2

for entry in manifest["volumes"]:
    source = ROOT / entry["source"]
    packed_path = VOLUME_DIR / entry["file"]
    packed = packed_path.read_bytes()
    assert hashlib.sha256(packed).hexdigest() == entry["sha256"]
    assert hashlib.sha256(source.read_bytes()).hexdigest() == entry["sourceSHA256"]

    decoded = gzip.decompress(packed)
    header = struct.unpack_from("<5I", decoded)
    assert header == (0x53504C56, 1, *entry["dimensions"])
    actual = np.frombuffer(decoded, dtype="<i2", offset=20)
    original, _ = nrrd.read(str(source), index_order="F")
    assert actual.size == original.size
    assert np.array_equal(actual, np.asarray(original, dtype="<i2").ravel(order="F"))
    print(f"PASS: {entry['name']} voxels exactly match {entry['source']}")
