"""Check browser geometry against every referenced original VTK file.

uv run --with vtk --with numpy python tools/verify_spl_atlas.py
"""
import collections
import gzip
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
import vtk
from vtk.util.numpy_support import vtk_to_numpy

root=Path(__file__).resolve().parent.parent
assets=root/"assets"/"spl"
manifest=json.loads((assets/"atlas.json").read_text())
assert hashlib.sha256((root/manifest["source"]).read_bytes()).hexdigest()==manifest["sourceSHA256"]
metadata={r["label"]:r for r in manifest["regions"]}
assert len(metadata)==len(manifest["regions"])==328
assert len(manifest["duplicateReferences"])==3
seen=set()
counts=collections.Counter()
for pack in manifest["packs"]:
    raw=(assets/pack["file"]).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==pack["sha256"]
    data=gzip.decompress(raw)
    magic,version,count=struct.unpack_from("<3I",data)
    assert magic==0x53504C41 and version==1 and count==pack["count"]
    offset=12
    for _ in range(count):
        label,n,t,has_normals=struct.unpack_from("<4I",data,offset);offset+=16
        points=np.frombuffer(data,dtype="<f4",count=n*3,offset=offset).reshape(-1,3);offset+=n*12
        indices=np.frombuffer(data,dtype="<u4",count=t*3,offset=offset).reshape(-1,3);offset+=t*12
        normals=np.frombuffer(data,dtype="<f4",count=n*3,offset=offset).reshape(-1,3) if has_normals else None
        if has_normals:offset+=n*12
        assert label not in seen
        seen.add(label)
        region=metadata[label]
        assert region["group"]==pack["group"] and region["vertices"]==n and region["triangles"]==t
        assert np.isfinite(points).all() and indices.max()<n
        source=root/region["source"]
        assert hashlib.sha256(source.read_bytes()).hexdigest()==region["sha256"]
        reader=vtk.vtkPolyDataReader();reader.SetFileName(str(source));reader.Update()
        original=reader.GetOutput()
        assert np.array_equal(points,vtk_to_numpy(original.GetPoints().GetData())), source
        tri=vtk.vtkTriangleFilter();tri.SetInputData(original);tri.PassLinesOff();tri.PassVertsOff();tri.Update()
        output=tri.GetOutput()
        actual_indices=vtk_to_numpy(output.GetPolys().GetConnectivityArray()).reshape(-1,3)
        assert np.array_equal(indices,actual_indices), source
        if normals is not None:
            assert np.array_equal(normals,vtk_to_numpy(output.GetPointData().GetNormals())), source
        assert np.allclose(points.min(axis=0),region["bounds"][0])
        assert np.allclose(points.max(axis=0),region["bounds"][1])
        counts.update(vertices=n,triangles=t)
    assert offset==len(data)
    print("PASS:",pack["group"],count,"original meshes verified")
assert seen==set(metadata)
assert counts["vertices"]==manifest["vertices"]
assert counts["triangles"]==manifest["triangles"]
print("PASS: all 328 original source hashes, exact vertices, normals, triangle connectivity, bounds, and pack counts.")
