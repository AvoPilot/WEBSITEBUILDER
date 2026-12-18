import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial } from '@react-three/drei';
import { StudioLights, usePlacement, Parallax } from './shared.jsx';

// A glossy, slowly morphing sphere with a thin orbiting ring. Calm and premium.
export default function OrbHero({ palette, motion, placement }) {
  const speed = motion === 'lively' ? 2 : 1;
  const ring = useRef();
  const { position, scale } = usePlacement(placement);
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.15 * speed;
  });
  return (
    <>
      <StudioLights palette={palette} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 4, 5]} intensity={1.4} />
      <group position={position} scale={scale * 0.85}>
        <Parallax strength={0.3}>
          <Float speed={speed * 1.4} rotationIntensity={0.5} floatIntensity={0.8}>
            <mesh scale={1.35}>
              <icosahedronGeometry args={[1, 96]} />
              <MeshDistortMaterial color={palette.primary} roughness={0.16} metalness={0.5} distort={0.32} speed={speed * 1.5} envMapIntensity={1.6} />
            </mesh>
          </Float>
          <group rotation={[1.2, 0.2, 0]}>
            <mesh ref={ring}>
              <torusGeometry args={[2.15, 0.012, 16, 200]} />
              <meshStandardMaterial color={palette.accent} metalness={1} roughness={0.2} />
            </mesh>
          </group>
          <mesh position={[1.9, 0.9, 0.4]}>
            <sphereGeometry args={[0.09, 32, 32]} />
            <meshStandardMaterial color={palette.accent} metalness={0.6} roughness={0.25} />
          </mesh>
        </Parallax>
      </group>
    </>
  );
}
