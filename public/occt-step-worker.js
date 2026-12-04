/* global importScripts, occtimportjs */
let occtPromise = null;

function getOcct() {
  if (!occtPromise) {
    importScripts('/occt/occt-import-js.js');
    occtPromise = occtimportjs({
      locateFile(file) {
        return `/occt/${file}`;
      },
    });
  }
  return occtPromise;
}

self.onmessage = async function (event) {
  const { id, buffer } = event.data;
  try {
    const occt = await getOcct();
    const bytes = new Uint8Array(buffer);
    const result = occt.ReadStepFile(bytes, null);
    if (!result || !result.success || !Array.isArray(result.meshes)) {
      self.postMessage({ id, ok: false, error: 'STEP 文件解析失败或不包含有效网格' });
      return;
    }

    const meshes = result.meshes.map((mesh) => ({
      name: mesh.name || '',
      positions: new Float32Array(mesh.attributes.position.array),
      normals: mesh.attributes.normal
        ? new Float32Array(mesh.attributes.normal.array)
        : null,
      indices: mesh.index ? new Uint32Array(mesh.index.array) : null,
      color: Array.isArray(mesh.color) ? mesh.color : null,
    }));

    const transferables = [];
    for (const m of meshes) {
      transferables.push(m.positions.buffer);
      if (m.normals) transferables.push(m.normals.buffer);
      if (m.indices) transferables.push(m.indices.buffer);
    }

    self.postMessage({ id, ok: true, meshes }, transferables);
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'STEP 解析发生未知错误',
    });
  }
};
