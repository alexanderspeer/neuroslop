"""Convert the supplied 1 mm T1/T2 NRRD images for the browser slice viewer.

Run: uv run --with pynrrd --with numpy python tools/import_spl_volumes.py
"""
from __future__ import annotations

import gzip
import hashlib
import json
from pathlib import Path
import struct

import nrrd
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "spl" / "volumes"
SOURCES = (
    ("t1", "T1-weighted MRI", "brain-2017-01/volumes/imaging/A1_grayT1-1mm_resample.nrrd"),
    ("t2", "T2-weighted MRI", "brain-2017-01/volumes/imaging/A1_grayT2-1mm_resample.nrrd"),
)

OUTPUT.mkdir(parents=True, exist_ok=True)
volumes = []
for key, name, relative_source in SOURCES:
    source = ROOT / relative_source
    voxels, header = nrrd.read(str(source), index_order="F")
    if voxels.ndim != 3 or voxels.dtype.kind != "i":
        raise ValueError(f"Expected a 3D signed integer MRI volume: {source}")
    dimensions = tuple(int(value) for value in voxels.shape)
    if dimensions != (256, 256, 256):
        raise ValueError(f"Unexpected dimensions {dimensions}: {source}")

    positive = voxels[voxels > 0]
    low, high = np.percentile(positive, [1, 99.5]).tolist()
    payload = struct.pack("<5I", 0x53504C56, 1, *dimensions)
    payload += np.asarray(voxels, dtype="<i2").tobytes(order="F")
    packed = gzip.compress(payload, compresslevel=9, mtime=0)
    filename = f"{key}-1mm.bin.gz"
    (OUTPUT / filename).write_bytes(packed)

    volumes.append({
        "id": key,
        "name": name,
        "file": filename,
        "sha256": hashlib.sha256(packed).hexdigest(),
        "source": relative_source,
        "sourceSHA256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "dimensions": dimensions,
        "type": "int16",
        "space": header["space"],
        "spaceDirections": np.asarray(header["space directions"]).tolist(),
        "spaceOrigin": np.asarray(header["space origin"]).tolist(),
        "window": [round(float(low), 2), round(float(high), 2)],
        "voxelOrder": "NRRD axis 0 fastest: offset = i + nx * (j + ny * k)",
        "coordinateNote": "Source coordinates are LPS; the header directions are retained for patient orientation.",
    })
    print(f"Packed {name}: {dimensions}, window {low:.1f}–{high:.1f}, {len(packed):,} bytes")

(OUTPUT / "volumes.json").write_text(json.dumps({
    "format": "SPLV",
    "version": 1,
    "volumes": volumes,
}, indent=2) + "\n")
