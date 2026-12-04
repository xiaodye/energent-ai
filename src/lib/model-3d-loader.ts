import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js';
import {
  computeNormalizedTransform,
  detectModel3DFormat,
  type LoadedModel3D,
} from '@/lib/model-3d';

interface WorkerMeshPayload {
  name: string;
  positions: Float32Array;
  normals: Float32Array | null;
  indices: Uint32Array | null;
  color: [number, number, number] | null;
}

type WorkerResponse =
  | { id: number; ok: true; meshes: WorkerMeshPayload[] }
  | { id: number; ok: false; error: string };

let sharedWorker: Worker | null = null;
let nextRequestId = 1;

function getStepWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker('/occt-step-worker.js');
  }
  return sharedWorker;
}

function parseStepInWorker(
  buffer: ArrayBuffer,
  signal?: AbortSignal,
): Promise<WorkerMeshPayload[]> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('已取消加载', 'AbortError'));
      return;
    }

    const worker = getStepWorker();
    const requestId = nextRequestId++;

    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      cleanup();
      reject(new DOMException('已取消加载', 'AbortError'));
    };

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== requestId) return;
      cleanup();
      if (event.data.ok) {
        resolve(event.data.meshes);
      } else {
        reject(new Error(event.data.error));
      }
    };

    const handleError = (event: ErrorEvent) => {
      cleanup();
      reject(new Error(event.message || 'Web Worker 解析 STEP 失败'));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    signal?.addEventListener('abort', handleAbort);

    worker.postMessage({ id: requestId, buffer }, [buffer]);
  });
}

function buildGroupFromStepMeshes(meshes: WorkerMeshPayload[]): THREE.Group {
  const group = new THREE.Group();
  for (const item of meshes) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(item.positions, 3),
    );
    if (item.normals) {
      geometry.setAttribute(
        'normal',
        new THREE.BufferAttribute(item.normals, 3),
      );
    }
    if (item.indices) {
      geometry.setIndex(new THREE.BufferAttribute(item.indices, 1));
    }
    if (!item.normals) {
      geometry.computeVertexNormals();
    }

    const color = item.color
      ? new THREE.Color(item.color[0], item.color[1], item.color[2])
      : new THREE.Color('#94a3b8');

    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.15,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = item.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

function normalizeLoadedGroup(rawGroup: THREE.Group): LoadedModel3D {
  const wrapper = new THREE.Group();
  wrapper.add(rawGroup);

  const box = new THREE.Box3().setFromObject(rawGroup);
  const transform = computeNormalizedTransform({
    min: [box.min.x, box.min.y, box.min.z],
    max: [box.max.x, box.max.y, box.max.z],
  });

  rawGroup.scale.setScalar(transform.scale);
  rawGroup.position.set(
    transform.offset[0],
    transform.offset[1],
    transform.offset[2],
  );

  let meshCount = 0;
  let triangleCount = 0;

  rawGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      const geom = obj.geometry as THREE.BufferGeometry;
      if (geom.index) {
        triangleCount += Math.floor(geom.index.count / 3);
      } else {
        const pos = geom.getAttribute('position');
        if (pos) {
          triangleCount += Math.floor(pos.count / 3);
        }
      }
    }
  });

  const dispose = () => {
    rawGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((mat: THREE.Material) => mat.dispose());
        } else if (obj.material) {
          (obj.material as THREE.Material).dispose();
        }
      }
    });
  };

  return {
    group: wrapper,
    meshCount,
    triangleCount,
    targetY: transform.targetY,
    cameraDistance: transform.cameraDistance,
    dispose,
  };
}

export async function loadModel3D(
  url: string,
  fileName: string,
  signal?: AbortSignal,
): Promise<LoadedModel3D> {
  const format = detectModel3DFormat(fileName);
  if (!format) {
    throw new Error(`不支持的 3D 模型格式：${fileName}`);
  }

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`下载模型失败（HTTP ${response.status}）`);
  }

  const buffer = await response.arrayBuffer();
  if (signal?.aborted) {
    throw new DOMException('已取消加载', 'AbortError');
  }

  if (format === 'step') {
    const meshes = await parseStepInWorker(buffer, signal);
    if (meshes.length === 0) {
      throw new Error('STEP 文件中未包含可渲染的几何体');
    }
    return normalizeLoadedGroup(buildGroupFromStepMeshes(meshes));
  }

  if (format === '3mf') {
    const loader = new ThreeMFLoader();
    const group = loader.parse(buffer);
    return normalizeLoadedGroup(group);
  }

  if (format === 'stl') {
    const loader = new STLLoader();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.15,
      roughness: 0.55,
    });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    return normalizeLoadedGroup(group);
  }

  if (format === 'obj') {
    const loader = new OBJLoader();
    const text = new TextDecoder().decode(buffer);
    const group = loader.parse(text);
    return normalizeLoadedGroup(group);
  }

  // glb / gltf
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(buffer, '');
  const group = new THREE.Group();
  group.add(gltf.scene);
  return normalizeLoadedGroup(group);
}
