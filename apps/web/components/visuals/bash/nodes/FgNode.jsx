/* eslint-disable react/no-unknown-property */
'use client';
// FgNode.jsx — `fg`: bring a job to the FOREGROUND. A bright sphere that owns the "terminal"
// — two halos pulse outward from it.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function FgNode({
  position = [0, 0, 0],
  color = '#fb923c',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const haloA = useRef();
  const haloB = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    [haloA, haloB].forEach((h, i) => {
      const p = (t * 0.7 + i * 0.5) % 1;
      h.current.scale.setScalar(1 + p * 0.9);
      h.current.material.opacity = (1 - p) * (dim ? 0.05 : 0.35);
    });
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 1.4 : 0.9,
    metalness: 0.1,
    roughness: 0.2,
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
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      {[haloA, haloB].map((r, i) => (
        <mesh key={i} ref={r}>
          <sphereGeometry args={[0.55, 24, 24]} />
          <meshBasicMaterial color={color} transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
      <Html center position={[0, -1.05, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          fg
        </span>
      </Html>
    </group>
  );
}
