import { describe, expect, it } from 'vitest';
import {
  computeNormalizedTransform,
  detectModel3DFormat,
} from '@/lib/model-3d';

describe('model-3d helpers', () => {
  it('detects supported CAD and mesh 3D formats case-insensitively', () => {
    expect(detectModel3DFormat('cube_2000.step')).toBe('step');
    expect(detectModel3DFormat('part.STP')).toBe('step');
    expect(detectModel3DFormat('pumpkin-40697.3mf')).toBe('3mf');
    expect(detectModel3DFormat('robot.glb')).toBe('glb');
    expect(detectModel3DFormat('scene.gltf')).toBe('glb');
    expect(detectModel3DFormat('bracket.stl')).toBe('stl');
    expect(detectModel3DFormat('mesh.obj')).toBe('obj');
    expect(detectModel3DFormat('archive.zip')).toBeNull();
    expect(detectModel3DFormat('preview.png')).toBeNull();
  });

  it('normalizes a 2000x2000x2000mm CAD bounding box into target viewport extent resting on Y=0', () => {
    const transform = computeNormalizedTransform({
      min: [0, 0, 0],
      max: [2000, 2000, 2000],
    });

    expect(transform.scale).toBeCloseTo(4 / 2000, 5);
    expect(transform.offset[0]).toBeCloseTo(-2, 5);
    expect(transform.offset[1]).toBeCloseTo(0, 5);
    expect(transform.offset[2]).toBeCloseTo(-2, 5);
    expect(transform.targetY).toBeCloseTo(2, 5);
    expect(transform.cameraDistance).toBeGreaterThan(4);
  });

  it('handles degenerate zero-size bounds safely without NaN or Infinity', () => {
    const transform = computeNormalizedTransform({
      min: [1, 2, 3],
      max: [1, 2, 3],
    });

    expect(Number.isFinite(transform.scale)).toBe(true);
    expect(transform.scale).toBe(1);
    expect(transform.cameraDistance).toBeGreaterThan(0);
  });
});
