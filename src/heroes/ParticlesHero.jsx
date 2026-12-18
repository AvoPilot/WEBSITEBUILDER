import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isDark } from '../../shared/brief.js';
import { usePlacement, Parallax } from './shared.jsx';

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// A spiral galaxy of soft light points coloured from primary to accent.
export default function ParticlesHero({ palette, motion, placement }) {
  const speed = motion === 'lively' ? 2 : 1;
  const ref = useRef();
  const { position, scale } = usePlacement(placement);
  const dark = isDark(palette.background);

  const { positions, colors, map } = useMemo(() => {
    const count = 18000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const inner = new THREE.Color(palette.accent);
    const outer = new THREE.Color(palette.primary);
    const white = new THREE.Color(dark ? '#ffffff' : palette.text);
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.5) * 5.2;
      const branch = ((i % 4) / 4) * Math.PI * 2;
      const angle = branch + r * 0.9;
      const spread = (n) => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * n * (0.25 + r * 0.12);
      positions[i * 3] = Math.cos(angle) * r + spread(1);
      positions[i * 3 + 1] = spread(0.5);
      positions[i * 3 + 2] = Math.sin(angle) * r + spread(1);
      const c = inner.clone().lerp(outer, Math.min(1, r / 4));
      if (Math.random() < 0.08) c.lerp(white, 0.7);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    return { positions, colors, map: dotTexture() };
  }, [palette.accent, palette.primary, palette.text, dark]);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.05 * speed;
  });

  return (
    <group position={position} scale={scale * 1.15}>
      <Parallax strength={0.2}>
        <group rotation={[0.55, 0, 0.15]}>
          <points ref={ref}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[positions, 3]} />
              <bufferAttribute attach="attributes-color" args={[colors, 3]} />
            </bufferGeometry>
            <pointsMaterial
              size={0.09}
              sizeAttenuation
              vertexColors
              map={map}
              transparent
              depthWrite={false}
              blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
            />
          </points>
        </group>
      </Parallax>
    </group>
  );
}
