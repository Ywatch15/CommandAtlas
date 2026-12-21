/* eslint-disable react/no-unknown-property */
'use client';
// EvalNode.jsx — `eval`: build a string, then execute it. A wireframe shell (the string)
// with a solid core spinning the opposite way (the result being evaluated).
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function EvalNode({
  position = [0, 0, 0],
  color = '#f472b6',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const outer = useRef();
  const inner = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    outer.current.rotation.set(t * 0.4, t * 0.6, 0);
    inner.current.rotation.set(-t * 1.1, -t * 0.8, 0);
    inner.current.scale.setScalar(0.8 + Math.abs(Math.sin(t * 1.8)) * 0.35); // "second expansion" pulse
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.4,
    metalness: 0.3,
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
      <mesh ref={outer}>
        <dodecahedronGeometry args={[0.8]} />
        <meshStandardMaterial {...mat} wireframe />
      </mesh>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <Html center position={[0, -1.15, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          eval
        </span>
      </Html>
    </group>
  );
}
