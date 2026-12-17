const MANIFEST_URL = './assets/spl/volumes/volumes.json';
const PLANES = {
  axial: {
    name: 'Horizontal · axial',
    axis: 'j',
    top: 'ANTERIOR',
    bottom: 'POSTERIOR',
    left: 'R',
    right: 'L',
  },
  coronal: {
    name: 'Coronal',
    axis: 'i',
    top: 'SUPERIOR',
    bottom: 'INFERIOR',
    left: 'R',
    right: 'L',
  },
  sagittal: {
    name: 'Sagittal',
    axis: 'k',
    top: 'SUPERIOR',
    bottom: 'INFERIOR',
    left: 'ANTERIOR',
    right: 'POSTERIOR',
  },
};

let manifestPromise;

async function manifest() {
  manifestPromise ||= fetch(MANIFEST_URL).then(async response => {
    if (!response.ok) throw new Error('The MRI volume manifest could not be loaded.');
    return response.json();
  });
  return manifestPromise;
}

async function loadVolume(id) {
  const index = await manifest();
  const entry = index.volumes.find(volume => volume.id === id);
  if (!entry) throw new Error(`Unknown MRI sequence: ${id}`);
  const response = await fetch(`./assets/spl/volumes/${entry.file}`);
  if (!response.ok) throw new Error(`${entry.name} could not be loaded.`);
  const buffer = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
  const header = new DataView(buffer);
  const dimensions = [header.getUint32(8, true), header.getUint32(12, true), header.getUint32(16, true)];
  const voxelCount = dimensions.reduce((product, dimension) => product * dimension, 1);
  if (header.getUint32(0, true) !== 0x53504c56 ||
      header.getUint32(4, true) !== 1 ||
      dimensions.some((dimension, axis) => dimension !== entry.dimensions[axis]) ||
      buffer.byteLength !== 20 + voxelCount * 2) {
    throw new Error(`${entry.name} has an invalid volume pack.`);
  }
  return {
    entry,
    dimensions,
    voxels: new Int16Array(buffer, 20, voxelCount),
  };
}

export function createSliceViewer() {
  const canvas = document.querySelector('#slice-canvas');
  const context = canvas.getContext('2d', { alpha: false });
  const loading = document.querySelector('#slice-loading');
  const sequenceSelect = document.querySelector('#slice-sequence');
  const slider = document.querySelector('#slice-slider');
  const windowSlider = document.querySelector('#slice-window');
  const cache = new Map();
  const activePlaneTabs = [...document.querySelectorAll('[data-plane]')];
  let plane = 'axial';
  let sequence = sequenceSelect.value;
  let volume = null;
  let windowPercent = Number(windowSlider.value);

  function setOrientation() {
    const labels = PLANES[plane];
    document.querySelector('#slice-plane-name').textContent = labels.name;
    document.querySelector('#slice-top-label').textContent = labels.top;
    document.querySelector('#slice-bottom-label').textContent = labels.bottom;
    document.querySelector('#slice-left-label').textContent = labels.left;
    document.querySelector('#slice-right-label').textContent = labels.right;
    activePlaneTabs.forEach(button => {
      const selected = button.dataset.plane === plane;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    slider.value = '128';
    draw();
  }

  function slicePosition() {
    const [nx, ny, nz] = volume.dimensions;
    const index = Number(slider.value);
    const world = 127.5 - index;
    const coordinate = plane === 'axial'
      ? `S ${Math.abs(world).toFixed(1)} mm`
      : plane === 'coronal'
        ? `${world >= 0 ? 'A' : 'P'} ${Math.abs(world).toFixed(1)} mm`
        : `${world >= 0 ? 'L' : 'R'} ${Math.abs(world).toFixed(1)} mm`;
    const axisSize = plane === 'axial' ? nz : plane === 'coronal' ? nx : ny;
    document.querySelector('#slice-position').textContent = String(index);
    document.querySelector('#slice-coordinate').textContent = `Slice ${index + 1} / ${axisSize} · ${coordinate}`;
    document.querySelector('#slice-details').textContent =
      `1 mm isotropic · ${volume.entry.name} · ${nx} × ${ny} × ${nz}`;
  }

  function draw() {
    if (!volume) return;
    const [nx, ny, nz] = volume.dimensions;
    const fixedIndex = Number(slider.value);
    const low = volume.entry.window[0];
    const width = Math.max(1, (volume.entry.window[1] - low) * windowPercent / 100);
    const image = context.createImageData(canvas.width, canvas.height);
    const pixels = image.data;
    const indexOf = (i, j, k) => i + nx * (j + ny * k);

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        let i, j, k;
        if (plane === 'sagittal') {
          i = x;
          j = y;
          k = fixedIndex;
        } else if (plane === 'coronal') {
          i = fixedIndex;
          j = y;
          k = nx - 1 - x;
        } else {
          i = y;
          j = fixedIndex;
          k = nx - 1 - x;
        }
        const value = volume.voxels[indexOf(i, j, k)];
        const gray = Math.max(0, Math.min(255, Math.round((value - low) * 255 / width)));
        const pixel = 4 * (x + canvas.width * y);
        pixels[pixel] = gray;
        pixels[pixel + 1] = gray;
        pixels[pixel + 2] = gray;
        pixels[pixel + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    slicePosition();
    loading.hidden = true;
  }

  async function selectSequence(id) {
    sequence = id;
    loading.hidden = false;
    loading.textContent = `Loading ${sequenceSelect.selectedOptions[0].text} volume…`;
    try {
      if (!cache.has(id)) cache.set(id, await loadVolume(id));
      volume = cache.get(id);
      draw();
    } catch (error) {
      loading.hidden = false;
      loading.textContent = error instanceof Error ? error.message : 'MRI volume failed to load.';
    }
  }

  activePlaneTabs.forEach(button => button.addEventListener('click', () => {
    plane = button.dataset.plane;
    setOrientation();
  }));
  sequenceSelect.addEventListener('change', () => selectSequence(sequenceSelect.value));
  slider.addEventListener('input', draw);
  windowSlider.addEventListener('input', () => {
    windowPercent = Number(windowSlider.value);
    document.querySelector('#slice-window-value').textContent = `${windowPercent}%`;
    draw();
  });

  setOrientation();
  selectSequence(sequence);
}
