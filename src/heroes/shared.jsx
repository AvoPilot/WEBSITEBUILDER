import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

// Studio lighting made from light panels, so no HDR file has to be downloaded.
export function StudioLights({ palette }) {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer intensity={4} position={[0, 5, -6]} scale={[12, 3, 1]} color="#ffffff" />
      <Lightformer intensity={2.5} position={[-6, 1, 0]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} color={palette.accent} />
      <Lightformer intensity={2.5} position={[6, -1, 1]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} color={palette.primary} />
      <Lightformer intensity={1.5} position={[0, -5, 2]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} color={palette.surface} />
    </Environment>
  );
}

// Where the 3D subject sits inside its canvas, in world units.
export function usePlacement(placement) {
  const { width, height } = useThree((s) => s.viewport);
  if (placement === 'top') return { position: [0, height * 0.12, 0], scale: Math.min(1, height / 4.6) };
  if (placement === 'right') return { position: [width * 0.24, 0, 0], scale: Math.min(1, width / 6.5) };
  return { position: [0, 0, 0], scale: Math.min(1, Math.min(width, height) / 4.2) };
}

// Gently turns the scene toward the mouse.
export function Parallax({ children, strength = 0.25 }) {
  const ref = useRef();
  useFrame((state, dt) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-dt * 3);
    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, state.pointer.x * strength, k);
    ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, -state.pointer.y * strength * 0.6, k);
  });
  return <group ref={ref}>{children}</group>;
}
