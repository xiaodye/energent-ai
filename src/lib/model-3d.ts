import type { ComponentType } from 'react';
import type * as THREE from 'three';

export type Model3DFormat = 'step' | '3mf' | 'glb' | 'stl' | 'obj';

export interface Bounds3D {
  min: [number, number, number];
  max: [number, number, number];
}

export interface NormalizedModelTransform {
  scale: number;
  offset: [number, number, number];
  targetY: number;
  cameraDistance: number;
}

export interface LoadedModel3D {
  group: THREE.Group;
  meshCount: number;
  triangleCount: number;
  targetY: number;
  cameraDistance: number;
  dispose: () => void;
}

export type Model3DLoader = (
  url: string,
  fileName: string,
  signal?: AbortSignal,
) => Promise<LoadedModel3D>;

export interface Model3DViewportProps {
  model: LoadedModel3D;
  showGrid: boolean;
  wireframe: boolean;
  resetSignal: number;
  darkMode: boolean;
}

export type Model3DViewportComponent = ComponentType<Model3DViewportProps>;

export function detectModel3DFormat(fileName: string): Model3DFormat | null {
  const clean = fileName.split('?')[0] ?? fileName;
  const parts = clean.toLowerCase().split('.');
  const ext = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';

  switch (ext) {
    case 'step':
    case 'stp':
      return 'step';
    case '3mf':
      return '3mf';
    case 'glb':
    case 'gltf':
      return 'glb';
    case 'stl':
      return 'stl';
    case 'obj':
      return 'obj';
    default:
      return null;
  }
}

export function computeNormalizedTransform(
  bounds: Bounds3D,
  targetExtent = 4,
): NormalizedModelTransform {
  const sizeX = bounds.max[0] - bounds.min[0];
  const sizeY = bounds.max[1] - bounds.min[1];
  const sizeZ = bounds.max[2] - bounds.min[2];
  const maxDim = Math.max(sizeX, sizeY, sizeZ);

  if (!Number.isFinite(maxDim) || maxDim <= 1e-6) {
    return {
      scale: 1,
      offset: [0, 0, 0],
      targetY: 0,
      cameraDistance: targetExtent * 1.6,
    };
  }

  const scale = targetExtent / maxDim;
  const centerX = (bounds.min[0] + bounds.max[0]) / 2;
  const centerZ = (bounds.min[2] + bounds.max[2]) / 2;
  const minY = bounds.min[1];
  const scaledHeight = sizeY * scale;

  return {
    scale,
    offset: [-centerX * scale, -minY * scale, -centerZ * scale],
    targetY: scaledHeight / 2,
    cameraDistance: targetExtent * 1.7,
  };
}
