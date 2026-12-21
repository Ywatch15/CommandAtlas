/* eslint-disable react/no-unknown-property */
'use client';
// TypeNode.jsx — `type`: "what kind of thing is this name?" A tiny terminal with a blinking cursor
// and a floating "?" that cycles through the five answers.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

const KINDS = ['alias', 'keyword', 'function', 'builtin', 'file'];

export default function TypeNode({
  position = [0, 0, 0],
  color = '#fbbf24',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const cursor = useRef();
  const lastKind = useRef(0);
  const [kind, setKind] = useState(0);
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
    cursor.current.visible = Math.floor(t * 2) % 2 === 0;
    const k = Math.floor(t / 1.6) % KINDS.length;
    if (k !== lastKind.current) {
      lastKind.current = k;
      setKind(k);
    }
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
        <boxGeometry args={[1.5, 0.95, 0.14]} />
        <meshStandardMaterial {...mat} color="#0f172a" emissive={color} emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[-0.45, 0.1, 0.09]}>
        <boxGeometry args={[0.28, 0.06, 0.02]} />
        <meshStandardMaterial {...mat} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[-0.45, -0.1, 0.09]}>
        <boxGeometry args={[0.5, 0.06, 0.02]} />
        <meshStandardMaterial {...mat} emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={cursor} position={[0.1, -0.1, 0.09]}>
        <boxGeometry args={[0.12, 0.16, 0.02]} />
        <meshBasicMaterial color="#fff" transparent opacity={dim ? 0.2 : 1} />
      </mesh>
      <Html
        center
        position={[0.38, 0.1, 0.12]}
        distanceFactor={10}
        transform={false}
        style={{ pointerEvents: 'none' }}
      >
        <span
          style={{
            font: '500 9px ui-monospace, monospace',
            color,
            opacity: dim ? 0.2 : 0.95,
            whiteSpace: 'nowrap',
          }}
        >
          {KINDS[kind]}
        </span>
      </Html>
      <Html center position={[0, -0.95, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          type
        </span>
      </Html>
    </group>
  );
}
