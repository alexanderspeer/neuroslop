# Neuroatlas — your SPL-PNL Brain Atlas

The app now uses **only the supplied `brain-2017-01` models** for anatomy. It retains region descriptions, searchable guides, saved regions, visual/function quizzes, focused practice, and local progress.

## Run

```sh
python3 -m http.server 8000
```

Open **http://localhost:8000** in a modern browser with WebGL2 and `DecompressionStream`. No Node installation or frontend build is required.

## Supplied model coverage

`brain-2017-01/atlasStructure.json` contains 331 structure references pointing to **328 distinct VTK files**. Three duplicate references to identical files are consolidated. The registry selects the intended mesh where the directory also contains alternate versions.

| Anatomical group | Models |
|---|---:|
| Cerebral cortex | 70 |
| Basal ganglia and limbic structures | 18 |
| Thalamic nuclei and internal laminae | 26 |
| Hypothalamic subdivisions and endocrine structures | 16 |
| Brainstem structures | 11 |
| Cerebellar subdivisions and nuclei | 64 |
| White matter and visual/limbic pathways | 17 |
| Ventricles and septum | 8 |
| Sulcal landmarks | 22 |
| Head, neck, and eyes | 76 |
| **Total** | **328** |

There are **1,552,777 supplied vertices and 2,934,960 rendered triangles**. Examples include separate internal/external pallidal segments, thalamic nuclei, hypothalamic subdivisions, substantia nigra, red nucleus, cerebellar lobules, dentate nucleus, and optic pathways.

### Geometry fidelity

- Source files in `brain-2017-01` are retained untouched.
- `tools/import_spl_atlas.py` reads the registry and converts its referenced legacy VTK files to compressed browser packs.
- All input vertex coordinates and supplied point normals are retained. Polygon and triangle-strip cells are triangulated for WebGL.
- **No smoothing, decimation, resampling, mesh synthesis, or mixing with the previous fsaverage geometry.**
- The native atlas RAS coordinates are displayed with the rigid axis transformation `(-y, z-10, -x)`. The MRML parent transform in the supplied scene is identity.
- Original atlas colors are used in the explorer. Quizzes use a temporary amber selection overlay so white/gray source structures are still clearly identifiable.
- Each guide links directly to its supplied `.vtk` file.

The `assets/spl/atlas.json` manifest records source paths, SHA-256 hashes, aliases, registry ancestry, colors, bounds, vertex/triangle counts, and pack hashes. The approximately 44 MB of compressed packs load locally.

## Explore

- **Deep anatomy:** cortex hidden; choose anatomical groups independently.
- **Transparent cortex:** use the native cortical meshes as spatial context, with adjustable opacity.
- **Whole brain:** show both hemispheres, transparent cortex, and all brain structure groups together; head and neck models remain off.
- **Cortical atlas:** explore the 70 supplied cortical regions.
- Rotate, pan, zoom, switch anatomical views and sides, highlight, isolate, or use fullscreen.
- Select a region card to reveal its group. Head/neck structures are framed individually because they extend outside the brain.
- Filter all 328 models by anatomy type, group, source name, or function.
- Switch between light and dark themes with the control in the top bar; the choice is saved in this browser.

This source has no inflated-surface model, so the previous inflation control is replaced by a native-mesh indicator. Highlight and isolation expose buried structures without altering the supplied geometry.

## Learn and quiz

Every loaded structure has an educational description, functions, example, and anatomical identification clue:

- Existing descriptions are retained where the anatomical identity matches, including many cortical parcels, basal ganglia, hippocampus, amygdala, thalamus, ventricles, and corpus callosum.
- New guides cover additional nuclei, hypothalamic subdivisions, cerebellar parcels, tracts, sulci, muscles, and eye structures.
- Cerebellar `v`, `m`, `l/l1`, and `l2` codes are expanded using the supplied registry’s vermis and hemispheric-zone groups.
- Spatial hypothalamic labels are not falsely described as individual microscopic nuclei; the combined FaGE label remains combined.
- Quiz sets target cortical regions (including frontal, parietal, temporal, occipital, limbic, and insular cortex) or specific subcortical groups such as basal ganglia, limbic system, thalamus, hypothalamus, brainstem, and cerebellum. Pathways, ventricles, sulcal landmarks, and all-brain review are also available.
- Rounds contain up to six questions; very small pools use shorter rounds rather than repeating the same region.
- Flashcards use the same anatomical groups as quizzes. The card front shows the structure name; the reverse shows its definition.
- Focused practice: three questions for a selected region.
- Visual questions render the actual supplied meshes with neighboring anatomy faded.
- Distractors use matching laterality, exclude equivalent guide families, and avoid duplicate descriptions/functions/examples.
- Existing scores are retained. Saved regions and historical region references are migrated where a corresponding anatomical identity exists in the new dataset; unmatched references are retained rather than deleted.

## Reproduce and verify

```sh
uv run --with vtk --with numpy python tools/import_spl_atlas.py
uv run --with vtk --with numpy python tools/verify_spl_atlas.py
uv run --with pynrrd --with numpy python tools/import_spl_volumes.py
uv run --with pynrrd --with numpy python tools/verify_spl_volumes.py
```

The previous generated geometry and conversion scripts remain on disk for provenance but are **not imported or fetched by the app**. Active geometry requests are exclusively under `assets/spl/`.

The source package contains the detailed label map and per-label metadata in `brain-2017-01/labelinfo/`. The 328-model 3D explorer displays the registered VTK surfaces directly; label-map volumes are not required. The separate MRI slice viewer loads the supplied 1 mm T1/T2 images on demand.

The separate **MRI slices** viewer uses the supplied 1 mm resampled T1- and T2-weighted NRRD volumes. Browser copies are stored under `assets/spl/volumes/`; their voxel values, dimensions, source paths, and orientation metadata are retained. The viewer provides sagittal, coronal, and axial/transverse planes with slice-position and window/contrast controls. Volumes are loaded only when that viewer is opened.

## Attribution

The SPL-PNL Brain Atlas was developed by the Surgical Planning Lab, Psychiatry Neuroimaging Lab, and collaborators at Brigham and Women’s Hospital and other institutions. It is an automatic- and expert-segmented atlas derived from a single normal subject.

- Supplied attribution and funding acknowledgements: `brain-2017-01/README.md`
- Supplied license: `brain-2017-01/LICENSE.md` (3D Slicer License)
- Atlas reference: http://www.spl.harvard.edu/publications/item/view/1265
- Three.js / OrbitControls: `vendor/LICENSE` (MIT)

Descriptions are educational summaries, not quotations from the atlas metadata. Functions depend on distributed networks; anatomical subdivisions are not necessarily exclusive functional units. Progress and bookmarks remain in this browser’s local storage, with no account or backend.
