/* eslint-disable react/no-unknown-property */
'use client';
// SetNode.jsx — `set`: shell options & positional parameters. A turning gear with a counter-rotating
// inner cog — tuning the machinery.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

const TEETH = 10;

export default function SetNode({
  position = [0, 0, 0],
  color = '#22d3ee',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const gear = useRef();
  const cog = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = Math.sin(t * 0.5) * 0.5;
    gear.current.rotation.z = t * 0.7;
    cog.current.rotation.z = -t * 1.4;
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.35,
    metalness: 0.6,
    roughness: 0.3,
    transparent: true,
    opacity: dim ? 0.18 : 1,
  };

  return (
    <group
      ref={root}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        hovered.current = true;
        onHover?.(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        hovered.current = false;
        onHover?.(false);
        document.body.style.cursor = '';
      }}
    >
      <group ref={gear}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.17, 12, 40]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        {Array.from({ length: TEETH }, (_, i) => {
          const a = (i / TEETH) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0]}
              rotation={[0, 0, a]}
            >
              <boxGeometry args={[0.24, 0.17, 0.34]} />
              <meshStandardMaterial {...mat} />
            </mesh>
          );
        })}
      </group>
      <mesh ref={cog} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.3, 6]} />
        <meshStandardMaterial {...mat} color="#fff" emissive={color} emissiveIntensity={0.6} />
      </mesh>
      <Html center position={[0, -1.25, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          set
        </span>
      </Html>
    </group>
  );
}
