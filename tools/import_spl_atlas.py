"""Import user-supplied SPL-PNL VTK geometry without smoothing or decimation.

uv run --with vtk --with numpy python tools/import_spl_atlas.py
"""
import collections
import gzip
import hashlib
import json
from pathlib import Path
import re
import struct

import numpy as np
import vtk
from vtk.util.numpy_support import vtk_to_numpy

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "brain-2017-01"
OUTPUT = ROOT / "assets" / "spl"
OUTPUT.mkdir(exist_ok=True)
nodes = json.loads((SOURCE / "atlasStructure.json").read_text())
lookup = {n["@id"]: n for n in nodes}
parents = collections.defaultdict(list)
for node in nodes:
    if node.get("@type") == "Group":
        for child in node.get("member", []):
            parents[child].append(node["@id"])

def ancestry(identifier, visited=None):
    visited = set() if visited is None else visited
    for parent in parents[identifier]:
        if parent not in visited:
            visited.add(parent)
            ancestry(parent, visited)
    return sorted(lookup[x].get("annotation", {}).get("name", x) for x in visited)

def category(label, name):
    if 4000 <= label < 5000 or label == 3: return "head-neck"
    if 1000 <= label < 3000: return "cortex"
    if label >= 5000: return "sulci"
    if 300 <= label <= 377 or label in (7,46): return "cerebellum"
    if 500 <= label <= 525: return "thalamus"
    if 380 <= label <= 389 or label in (72,3002,3003,3008,3011,3012): return "hypothalamus"
    if label in (4,5,15,19,24,43,44,96): return "ventricles"
    if label in (2,41,100,142,200,3004,3005,3007,77,78,85,215,216) or 3030<=label<=3033: return "tracts"
    if label in (35,40,61,66,71,79,84) or 3020<=label<=3023: return "brainstem"
    return "deep"

unique = {}
duplicates = []
for node in nodes:
    if node.get("@type") != "Structure": continue
    selector = next(x for x in node["sourceSelector"] if "GeometrySelector" in x.get("@type", []))
    path = lookup[selector["dataSource"]]["source"]
    if path in unique:
        unique[path]["aliases"].append(node["@id"])
        duplicates.append({"alias":node["@id"],"source":path})
        continue
    label = next(x["dataKey"] for x in node["sourceSelector"] if "LabelMapSelector" in x.get("@type", []))
    name = node["annotation"]["name"]
    hemi = "left" if re.search(r"\bleft\b", name) else "right" if re.search(r"\bright\b", name) else "midline"
    unique[path] = {
        "id":f"spl-{label}", "label":label, "source":str(Path("brain-2017-01")/path),
        "sourceName":name,"sourceID":node["@id"],"aliases":[],
        "hemisphere":hemi,"group":category(label,name),
        "color":node.get("renderOption",{}).get("color","rgb(170,180,190)"),
        "ancestry":ancestry(node["@id"]),
    }

packs = collections.defaultdict(list)
metadata = []
for source, entry in sorted(unique.items(), key=lambda pair: pair[1]["label"]):
    file = SOURCE/source
    assert file.exists(), file
    reader = vtk.vtkPolyDataReader()
    reader.SetFileName(str(file)); reader.Update()
    poly = reader.GetOutput()
    assert poly.GetNumberOfPoints(), file
    triangulate = vtk.vtkTriangleFilter()
    triangulate.SetInputData(poly); triangulate.PassLinesOff(); triangulate.PassVertsOff(); triangulate.Update()
    output = triangulate.GetOutput()
    points = vtk_to_numpy(output.GetPoints().GetData()).astype("<f4")
    offsets = vtk_to_numpy(output.GetPolys().GetOffsetsArray())
    assert (np.diff(offsets) == 3).all(), file
    indices = vtk_to_numpy(output.GetPolys().GetConnectivityArray()).reshape(-1,3).astype("<u4")
    # Triangulation preserves all supplied vertices; no invented or adjusted mesh.
    assert np.array_equal(points, vtk_to_numpy(poly.GetPoints().GetData()))
    normals = output.GetPointData().GetNormals()
    normal_array = vtk_to_numpy(normals).astype("<f4") if normals is not None else None
    n, t = len(points), len(indices)
    record = struct.pack("<4I", entry["label"],n,t,1 if normal_array is not None else 0)
    record += points.tobytes() + indices.tobytes()
    if normal_array is not None: record += normal_array.tobytes()
    packs[entry["group"]].append(record)
    entry.update({
        "sha256":hashlib.sha256(file.read_bytes()).hexdigest(),
        "vertices":n,"triangles":t,
        "center":points.mean(axis=0,dtype=np.float64).round(5).tolist(),
        "bounds":np.stack([points.min(axis=0),points.max(axis=0)]).tolist(),
    })
    metadata.append(entry)

files = []
for group, records in packs.items():
    content = struct.pack("<3I",0x53504C41,1,len(records)) + b"".join(records)
    packed = gzip.compress(content, compresslevel=9, mtime=0)
    filename = f"{group}.bin.gz"
    (OUTPUT/filename).write_bytes(packed)
    files.append({"group":group,"file":filename,"count":len(records),"bytes":len(packed),"sha256":hashlib.sha256(packed).hexdigest()})
    print(group, len(records),"models,", len(packed),"compressed bytes")

manifest = {
    "name":"SPL-PNL Brain Atlas", "edition":"brain-2017-01",
    "source":"brain-2017-01/atlasStructure.json",
    "sourceSHA256":hashlib.sha256((SOURCE/"atlasStructure.json").read_bytes()).hexdigest(),
    "coordinates":"Native atlas RAS, millimeters; MRML parent transform is identity",
    "processing":"Original VTK vertices and normals; polygon/strip triangulation only. No smoothing, decimation, resampling, or synthetic geometry.",
    "modelCount":len(metadata),"vertices":sum(x["vertices"] for x in metadata),
    "triangles":sum(x["triangles"] for x in metadata),
    "duplicateReferences":duplicates,"packs":files,"regions":metadata,
}
(OUTPUT/"atlas.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("TOTAL",manifest["modelCount"],"models",manifest["vertices"],"vertices",manifest["triangles"],"triangles")
