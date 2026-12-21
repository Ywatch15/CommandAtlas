/* eslint-disable react/no-unknown-property */
'use client';
// BashNode.jsx — `bash`: the root shell. A glowing torus-knot "core" wrapped in orbiting rings.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function BashNode({
  position = [0, 0, 0],
  color = '#a78bfa',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const knot = useRef();
  const ringA = useRef();
  const ringB = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    knot.current.rotation.set(t * 0.5, t * 0.8, 0);
    ringA.current.rotation.set(t * 0.6, 0, t * 0.3);
    ringB.current.rotation.set(0, t * 0.7, t * 0.4);
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.4,
    metalness: 0.4,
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
      <mesh ref={knot}>
        <torusKnotGeometry args={[0.42, 0.13, 128, 16]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh ref={ringA}>
        <torusGeometry args={[0.85, 0.018, 8, 64]} />
        <meshStandardMaterial {...mat} emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={ringB}>
        <torusGeometry args={[1.0, 0.014, 8, 64]} />
        <meshStandardMaterial {...mat} emissiveIntensity={0.8} />
      </mesh>
      <Html center position={[0, -1.35, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          bash
        </span>
      </Html>
    </group>
  );
}
