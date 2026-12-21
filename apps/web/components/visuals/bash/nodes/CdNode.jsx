/* eslint-disable react/no-unknown-property */
'use client';
// CdNode.jsx — `cd`: change directory. A cone "cursor" hops from one folder slab to the other.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function CdNode({
  position = [0, 0, 0],
  color = '#34d399',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const arrow = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    const p = (t * 0.7) % 1; // 0 → 1 hop progress
    arrow.current.position.x = -0.65 + p * 1.3;
    arrow.current.position.y = 0.35 + Math.sin(p * Math.PI) * 0.45;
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
      {[-0.65, 0.65].map((x) => (
        <mesh key={x} position={[x, -0.1, 0]}>
          <boxGeometry args={[0.8, 0.14, 0.8]} />
          <meshStandardMaterial {...mat} emissiveIntensity={0.25} />
        </mesh>
      ))}
      <mesh ref={arrow} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.2, 0.55, 20]} />
        <meshStandardMaterial {...mat} emissiveIntensity={active ? 1.2 : 0.7} />
      </mesh>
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
          cd
        </span>
      </Html>
    </group>
  );
}
