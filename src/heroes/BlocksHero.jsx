import { Float, RoundedBox } from '@react-three/drei';
import { StudioLights, usePlacement, Parallax } from './shared.jsx';

// Chunky floating shapes in the brand colours. Bold and graphic.
export default function BlocksHero({ palette, motion, placement }) {
  const speed = motion === 'lively' ? 2.2 : 1.2;
  const { position, scale } = usePlacement(placement);
  const mat = (color, rough = 0.35) => <meshStandardMaterial color={color} roughness={rough} metalness={0.05} envMapIntensity={1.1} />;
  return (
    <>
      <StudioLights palette={palette} />
      <directionalLight position={[3, 5, 4]} intensity={1.2} />
      <group position={position} scale={scale}>
        <Parallax strength={0.35}>
          <Float speed={speed} rotationIntensity={0.8} floatIntensity={0.6}>
            <RoundedBox args={[1.5, 1.5, 1.5]} radius={0.18} smoothness={6} position={[-0.6, 0.15, 0]} rotation={[0.5, 0.7, 0]}>
              {mat(palette.primary)}
            </RoundedBox>
          </Float>
          <Float speed={speed * 1.2} rotationIntensity={1} floatIntensity={0.9}>
            <mesh position={[1.25, 0.95, -0.6]} rotation={[0.9, 0.2, 0.3]}>
              <torusGeometry args={[0.62, 0.24, 48, 96]} />
              {mat(palette.accent, 0.25)}
            </mesh>
          </Float>
          <Float speed={speed * 0.9} rotationIntensity={0.7} floatIntensity={1.1}>
            <mesh position={[1.1, -1.05, 0.5]}>
              <sphereGeometry args={[0.5, 64, 64]} />
              {mat(palette.surface, 0.2)}
            </mesh>
          </Float>
          <Float speed={speed * 1.4} rotationIntensity={1.2} floatIntensity={0.8}>
            <mesh position={[-1.75, -1.15, 0.6]} rotation={[0.3, 0.4, 0.8]}>
              <coneGeometry args={[0.42, 0.85, 48]} />
              {mat(palette.accent, 0.3)}
            </mesh>
          </Float>
          <Float speed={speed * 0.8} rotationIntensity={0.6} floatIntensity={1}>
            <mesh position={[-1.6, 1.35, -0.8]}>
              <icosahedronGeometry args={[0.34, 0]} />
              {mat(palette.primary, 0.4)}
            </mesh>
          </Float>
        </Parallax>
      </group>
    </>
  );
}
