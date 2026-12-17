"""Extract structures from the SAME fsaverage subject as the cortical surfaces.

uv run --with nibabel --with scikit-image python tools/build_subcortex.py /path/to/fsaverage-root.zip
"""
import gzip
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import zipfile

import nibabel as nib
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix, diags
from skimage.measure import marching_cubes

root = Path(__file__).resolve().parent.parent
archive = Path(sys.argv[1])
assert hashlib.md5(archive.read_bytes()).hexdigest() == "edad902f15196bdd0c98521e657f41b6"
paired = [
    ("thalamus", 10, 49), ("caudate", 11, 50), ("putamen", 12, 51),
    ("pallidum", 13, 52), ("hippocampus", 17, 53), ("amygdala", 18, 54),
    ("accumbens", 26, 58), ("ventral-diencephalon", 28, 60),
    ("cerebellar-cortex", 8, 47), ("lateral-ventricle", 4, 43),
]
structures = [(f"{side}-{key}", key, side, [label])
              for key, left, right in paired for side, label in [("left", left), ("right", right)]]
structures += [
    ("midline-brainstem", "brainstem", "midline", [16]),
    ("midline-third-ventricle", "third-ventricle", "midline", [14]),
    ("midline-fourth-ventricle", "fourth-ventricle", "midline", [15]),
    ("midline-corpus-callosum", "corpus-callosum", "midline", [251, 252, 253, 254, 255]),
]
with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(archive) as z:
    source = z.read("fsaverage/mri/aseg.mgz")
    path = Path(temp) / "aseg.mgz"
    path.write_bytes(source)
    image = nib.load(path)
    data = np.asarray(image.dataobj)
    # Surface RAS / tkregister RAS is the coordinate system used by the native
    # pial files. The scanner affine is deliberately NOT used here.
    vox_to_surface = image.header.get_vox2ras_tkr()
    entries, geometry = [], []
    for identifier, key, side, labels in structures:
        mask = np.isin(data, labels)
        locations = np.argwhere(mask)
        assert len(locations), f"Missing segmentation {labels}"
        lower = np.maximum(locations.min(axis=0)-2, 0)
        upper = np.minimum(locations.max(axis=0)+3, data.shape)
        crop = mask[tuple(slice(a,b) for a,b in zip(lower,upper))]
        # Mild voxel-scale anti-staircasing, not a finer source resolution.
        field = gaussian_filter(crop.astype(np.float32), sigma=0.5)
        vertices, faces, _, _ = marching_cubes(field, level=0.5, allow_degenerate=False)
        # Non-shrinking Taubin smoothing removes voxel stair-steps while keeping
        # native scale and topology; it does not add subdivisions or resolution.
        edges = np.concatenate([faces[:, [0,1]], faces[:, [1,2]], faces[:, [2,0]]])
        edges = np.concatenate([edges, edges[:, ::-1]])
        adjacency = coo_matrix((np.ones(len(edges)), (edges[:,0], edges[:,1])),
                               shape=(len(vertices), len(vertices))).tocsr()
        adjacency.data[:] = 1
        averaging = diags(1 / np.asarray(adjacency.sum(axis=1)).ravel()) @ adjacency
        for _ in range(5):
            for strength in (0.5, -0.53):
                vertices += strength * (averaging @ vertices - vertices)
        vertices = nib.affines.apply_affine(vox_to_surface, vertices + lower)
        center = nib.affines.apply_affine(vox_to_surface, locations.mean(axis=0))
        entry = {
            "id": identifier, "key": key, "hemisphere": side,
            "asegLabels": labels, "center": np.round(center, 4).tolist(),
            "vertices": len(vertices), "triangles": len(faces),
            "volumeMm3": int(mask.sum()) * float(np.prod(image.header.get_zooms()[:3])),
            "bounds": np.round([vertices.min(axis=0), vertices.max(axis=0)], 3).tolist(),
        }
        entries.append(entry)
        geometry.append({
            "id": identifier, "positions": np.round(vertices, 3).ravel().tolist(),
            "indices": faces.ravel().tolist(),
        })
        print(identifier, len(vertices), "vertices", len(faces), "triangles")
    encoded = gzip.compress(json.dumps(geometry, separators=(",", ":")).encode(), mtime=0)
    (root / "assets" / "subcortex-meshes.json.gz").write_bytes(encoded)
    meta = {
        "source": "fsaverage/mri/aseg.mgz",
        "sourceSHA256": hashlib.sha256(source).hexdigest(),
        "coordinateSystem": "FreeSurfer surface RAS (vox2ras_tkr)",
        "voxelSizeMm": list(map(float, image.header.get_zooms()[:3])),
        "voxToSurfaceRAS": vox_to_surface.tolist(),
        "smoothing": "Gaussian sigma 0.5 voxels; marching cubes at 0.5; five Taubin pairs (0.5, -0.53)",
        "file": "subcortex-meshes.json.gz",
        "sha256": hashlib.sha256(encoded).hexdigest(),
        "structures": entries,
    }
    (root / "assets" / "subcortex.json").write_text(json.dumps(meta, indent=2) + "\n")
    print(len(entries), "structures;", len(encoded), "compressed bytes")
