/* eslint-disable react/no-unknown-property */
'use client';
// BindNode.jsx — `bind`: key bindings for Readline. Three keycaps that get "pressed" in sequence.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function BindNode({
  position = [0, 0, 0],
  color = '#22d3ee',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const caps = [useRef(), useRef(), useRef()];
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = Math.sin(t * 0.6) * 0.35;
    caps.forEach((c, i) => {
      // each key dips once per 3-step cycle
      const phase = (((t * 1.4 - i) % 3) + 3) % 3;
      c.current.position.y = 0.2 - (phase < 0.4 ? Math.sin((phase / 0.4) * Math.PI) * 0.14 : 0);
    });
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.35,
    metalness: 0.3,
    roughness: 0.35,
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
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[2.0, 0.18, 0.8]} />
        <meshStandardMaterial {...mat} color="#1e293b" emissive="#0f172a" emissiveIntensity={0.2} />
      </mesh>
      {caps.map((ref, i) => (
        <mesh key={i} ref={ref} position={[(i - 1) * 0.62, 0.2, 0]}>
          <boxGeometry args={[0.5, 0.28, 0.5]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      ))}
      <Html center position={[0, -0.85, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          bind
        </span>
      </Html>
    </group>
  );
}
