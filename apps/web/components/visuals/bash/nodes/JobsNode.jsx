/* eslint-disable react/no-unknown-property */
'use client';
// JobsNode.jsx — `jobs`: the job table. A stack of three slabs (jobs) each with a status LED —
// running jobs bob, the stopped one sits still and glows amber.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

const STATUS = ['#4ade80', '#fbbf24', '#4ade80']; // Running · Stopped · Running

export default function JobsNode({
  position = [0, 0, 0],
  color = '#fb923c',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const slabs = [useRef(), useRef(), useRef()];
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = t * 0.5;
    slabs.forEach((s, i) => {
      const running = i !== 1;
      s.current.position.x = running ? Math.sin(t * 2 + i) * 0.08 : 0;
    });
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.8 : 0.3,
    metalness: 0.3,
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
      {slabs.map((ref, i) => (
        <group key={i} ref={ref} position={[0, (1 - i) * 0.4, 0]}>
          <mesh>
            <boxGeometry args={[1.3, 0.28, 0.7]} />
            <meshStandardMaterial {...mat} />
          </mesh>
          <mesh position={[-0.5, 0, 0.36]}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color={STATUS[i]} transparent opacity={dim ? 0.2 : 1} />
          </mesh>
        </group>
      ))}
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
          jobs
        </span>
      </Html>
    </group>
  );
}
