"""Convert native fsaverage + Desikan–Killiany labels into browser assets.

Run: uv run --with nibabel python tools/build_atlas.py /path/to/fsaverage-root.zip
Source: https://github.com/mne-tools/mne-data/releases/tag/fsaverage-1.1
"""
import gzip
import hashlib
import json
from pathlib import Path
import struct
import sys
import tempfile
import zipfile

import nibabel.freesurfer.io as fs
import numpy as np

root = Path(__file__).resolve().parent.parent
archive = Path(sys.argv[1])
assert hashlib.md5(archive.read_bytes()).hexdigest() == "edad902f15196bdd0c98521e657f41b6"
metadata = {"atlas": "Desikan–Killiany", "template": "fsaverage (native 164k)", "hemispheres": {}}
with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(archive) as z:
    for hemi, side in [("lh", "left"), ("rh", "right")]:
        paths = {}
        for kind, directory, suffix in [
            ("pial", "surf", "pial"), ("inflated", "surf", "inflated"),
            ("labels", "label", "aparc.annot"),
        ]:
            member = f"fsaverage/{directory}/{hemi}.{suffix}"
            paths[kind] = Path(temp) / f"{hemi}.{suffix}"
            paths[kind].write_bytes(z.read(member))
        pial, faces = fs.read_geometry(paths["pial"])
        inflated, inflated_faces = fs.read_geometry(paths["inflated"])
        labels, colors, names = fs.read_annot(paths["labels"])
        assert np.array_equal(faces, inflated_faces)
        names = [n.decode() for n in names]
        parcels = [i for i, name in enumerate(names) if name not in ("unknown", "corpuscallosum")]
        assert len(parcels) == 34 and len(pial) == 163842 and len(faces) == 327680
        # 0 means unassigned / medial wall. 1–34 are actual annotation labels.
        packed_labels = np.zeros(len(pial), dtype="<u2")
        entries = []
        for number, label in enumerate(parcels, 1):
            mask = labels == label
            assert mask.any()
            packed_labels[mask] = number
            entries.append({
                "label": number, "key": names[label],
                "color": "#" + "".join(f"{c:02x}" for c in colors[label, :3]),
                "vertices": int(mask.sum()),
                "center": np.round(pial[mask].mean(axis=0), 3).tolist(),
                "inflatedCenter": np.round(inflated[mask].mean(axis=0), 3).tolist(),
            })
        # Little-endian header: magic, vertex count, triangle count, format version.
        blob = struct.pack("<4I", 0x4E41544C, len(pial), len(faces), 1)
        blob += pial.astype("<f4").tobytes()
        blob += inflated.astype("<f4").tobytes()
        blob += faces.astype("<u4").tobytes()
        blob += packed_labels.tobytes()
        target = root / "assets" / f"atlas-{side}.bin.gz"
        target.write_bytes(gzip.compress(blob, compresslevel=9, mtime=0))
        metadata["hemispheres"][side] = {
            "vertices": len(pial), "triangles": len(faces), "regions": entries,
            "file": target.name, "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
        }
        print(side, len(pial), "vertices;", len(faces), "triangles;", len(entries), "parcels;", target.stat().st_size, "bytes")
(root / "assets" / "atlas.json").write_text(json.dumps(metadata, indent=2) + "\n")
