/* eslint-disable react/no-unknown-property */
'use client';
// BgNode.jsx — `bg`: resume a job in the BACKGROUND. A translucent cube that drifts and breathes
// quietly while a small core keeps running inside it.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function BgNode({
  position = [0, 0, 0],
  color = '#fb923c',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const shell = useRef();
  const core = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    shell.current.rotation.set(t * 0.2, t * 0.3, 0);
    shell.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.06);
    core.current.rotation.set(t * 1.6, t * 1.2, 0);
    core.current.position.y = Math.sin(t * 2) * 0.05;
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.35,
    metalness: 0.2,
    roughness: 0.4,
    transparent: true,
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
      <mesh ref={shell}>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial {...mat} opacity={dim ? 0.08 : 0.28} depthWrite={false} />
      </mesh>
      <mesh ref={core}>
        <octahedronGeometry args={[0.28]} />
        <meshStandardMaterial {...mat} opacity={dim ? 0.2 : 1} />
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
          bg
        </span>
      </Html>
    </group>
  );
}
