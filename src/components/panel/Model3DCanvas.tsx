import { useEffect, useRef, type ComponentRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Model3DViewportProps } from '@/lib/model-3d';

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

function CameraRig({
  distance,
  targetY,
  resetSignal,
}: {
  distance: number;
  targetY: number;
  resetSignal: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const offset = distance * 0.65;
    camera.position.set(offset, targetY + offset * 0.65, offset);
    camera.lookAt(0, targetY, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, targetY, 0);
      controlsRef.current.update();
    }
  }, [camera, distance, targetY, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={0.5}
      maxDistance={distance * 6}
    />
  );
}

function SceneModel({
  group,
  wireframe,
}: {
  group: THREE.Group;
  wireframe: boolean;
}) {
  useEffect(() => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const materials = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        for (const mat of materials) {
          if ('wireframe' in mat) {
            (mat as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        }
      }
    });
  }, [group, wireframe]);

  return <primitive object={group} />;
}

export default function Model3DCanvas({
  model,
  showGrid,
  wireframe,
  resetSignal,
  darkMode,
}: Model3DViewportProps) {
  const bgColor = darkMode ? '#0f172a' : '#e2e8f0';
  const gridMain = darkMode ? '#334155' : '#94a3b8';
  const gridSub = darkMode ? '#1e293b' : '#cbd5e1';

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 42, near: 0.05, far: 500, position: [5, 4, 5] }}
      className="h-full w-full"
    >
      <color attach="background" args={[bgColor]} />
      <ambientLight intensity={darkMode ? 0.75 : 0.9} />
      <hemisphereLight args={['#f8fafc', darkMode ? '#334155' : '#94a3b8', 0.85]} />
      <directionalLight position={[8, 12, 8]} intensity={1.2} />
      <directionalLight position={[-8, 6, -6]} intensity={0.55} />

      <SceneModel group={model.group} wireframe={wireframe} />

      {showGrid && (
        <>
          <gridHelper args={[16, 16, gridMain, gridSub]} />
          <axesHelper args={[3]} />
        </>
      )}

      <CameraRig
        distance={model.cameraDistance}
        targetY={model.targetY}
        resetSignal={resetSignal}
      />
    </Canvas>
  );
}
