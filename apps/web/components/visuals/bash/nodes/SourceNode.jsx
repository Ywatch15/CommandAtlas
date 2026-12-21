/* eslint-disable react/no-unknown-property */
'use client';
// SourceNode.jsx — `source` / `.`: run a file inside the current shell. A script page with lines of
// code and a bright "execution cursor" that walks down it, line by line.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

const LINES = [0.9, 0.6, 0.8, 0.45, 0.7];

export default function SourceNode({
  position = [0, 0, 0],
  color = '#f472b6',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const cursor = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = Math.sin(t * 0.6) * 0.5;
    const step = Math.floor((t * 2.2) % LINES.length);
    cursor.current.position.y = 0.48 - step * 0.24;
    cursor.current.position.x = -0.5 + LINES[step] * 0.9;
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.35,
    metalness: 0.2,
    roughness: 0.4,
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
      <mesh>
        <boxGeometry args={[1.1, 1.4, 0.08]} />
        <meshStandardMaterial {...mat} color="#1e293b" emissive={color} emissiveIntensity={0.12} />
      </mesh>
      {LINES.map((w, i) => (
        <mesh key={i} position={[-0.5 + (w * 0.9) / 2, 0.48 - i * 0.24, 0.06]}>
          <boxGeometry args={[w * 0.9, 0.07, 0.03]} />
          <meshStandardMaterial {...mat} emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh ref={cursor} position={[0, 0.48, 0.08]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial color="#fff" transparent opacity={dim ? 0.2 : 1} />
      </mesh>
      <Html center position={[0, -1.1, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          source
        </span>
      </Html>
    </group>
  );
}
