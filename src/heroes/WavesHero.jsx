import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLights, Parallax } from './shared.jsx';

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

// A flowing mesh gradient built from simplex noise.
const fragment = /* glsl */ `
uniform float uTime;
uniform vec3 uBg, uA, uB, uC;
varying vec2 vUv;
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
void main(){
  vec2 uv = vUv;
  float t = uTime;
  float n1 = snoise(vec3(uv * 1.3, t * 0.12));
  float n2 = snoise(vec3(uv * 1.9 + 7.0, t * 0.16));
  float n3 = snoise(vec3(uv * 2.6 - 3.0, t * 0.1));
  vec3 col = uBg;
  col = mix(col, uA, smoothstep(-0.15, 0.75, n1) * 0.95);
  col = mix(col, uB, smoothstep(0.0, 0.85, n2) * 0.85);
  col = mix(col, uC, smoothstep(0.35, 0.95, n3) * 0.5);
  float grain = fract(sin(dot(uv * 900.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += grain * 0.035;
  gl_FragColor = vec4(col, 1.0);
}
`;

function Gradient({ palette, speed }) {
  const ref = useRef();
  const { width, height } = useThree((s) => s.viewport);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBg: { value: new THREE.Color(palette.background) },
      uA: { value: new THREE.Color(palette.primary) },
      uB: { value: new THREE.Color(palette.accent) },
      uC: { value: new THREE.Color(palette.surface) },
    }),
    [palette.background, palette.primary, palette.accent, palette.surface]
  );
  useFrame((_, dt) => {
    if (ref.current) ref.current.uniforms.uTime.value += dt * speed;
  });
  return (
    <mesh position={[0, 0, -2]} scale={[width * 1.5, height * 1.5, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial ref={ref} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
  );
}

// Flowing colour field with a few glossy floating pebbles in front of it.
export default function WavesHero({ palette, motion }) {
  const speed = motion === 'lively' ? 1.8 : 1;
  const { width, height } = useThree((s) => s.viewport);
  const s = Math.min(1, Math.min(width, height) / 4);
  const glossy = (color) => <meshPhysicalMaterial color={color} roughness={0.08} clearcoat={1} clearcoatRoughness={0.05} metalness={0.1} />;
  return (
    <>
      <StudioLights palette={palette} />
      <Gradient palette={palette} speed={speed} />
      <group scale={s}>
        <Parallax strength={0.3}>
          <Float speed={speed * 1.5} floatIntensity={1.2} rotationIntensity={0.8}>
            <mesh position={[0.4, 0.5, 0]} scale={[1, 1, 1]}>
              <capsuleGeometry args={[0.45, 0.9, 16, 48]} />
              {glossy('#ffffff')}
            </mesh>
          </Float>
          <Float speed={speed * 1.2} floatIntensity={1.5} rotationIntensity={1}>
            <mesh position={[-1.1, -0.7, 0.5]} rotation={[0, 0, 1]}>
              <torusGeometry args={[0.42, 0.18, 32, 96]} />
              {glossy(palette.primary)}
            </mesh>
          </Float>
          <Float speed={speed} floatIntensity={1} rotationIntensity={0.6}>
            <mesh position={[1.3, -1, 0.3]}>
              <sphereGeometry args={[0.32, 48, 48]} />
              {glossy(palette.accent)}
            </mesh>
          </Float>
        </Parallax>
      </group>
    </>
  );
}
