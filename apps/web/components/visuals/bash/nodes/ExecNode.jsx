/* eslint-disable react/no-unknown-property */
'use client';
// ExecNode.jsx — `exec`: replace the shell process and never come back. A rocket that
// shudders on the pad with a flickering flame, plus a shockwave ring.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function ExecNode({
  position = [0, 0, 0],
  color = '#f472b6',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const rocket = useRef();
  const flame = useRef();
  const wave = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    rocket.current.position.x = Math.sin(t * 40) * 0.012;
    rocket.current.position.y = 0.05 + Math.sin(t * 2) * 0.06;
    flame.current.scale.set(1, 0.7 + Math.random() * 0.7, 1);
    const p = (t * 0.8) % 1;
    wave.current.scale.setScalar(0.4 + p * 1.8);
    wave.current.material.opacity = (1 - p) * (dim ? 0.1 : 0.6);
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.35,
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
      <group ref={rocket}>
        <mesh>
          <capsuleGeometry args={[0.22, 0.6, 8, 20]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <coneGeometry args={[0.22, 0.4, 20]} />
          <meshStandardMaterial {...mat} color="#fff" emissive="#fff" emissiveIntensity={0.2} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[
              Math.cos((i * Math.PI * 2) / 3) * 0.26,
              -0.35,
              Math.sin((i * Math.PI * 2) / 3) * 0.26,
            ]}
            rotation={[0, -(i * Math.PI * 2) / 3, 0]}
          >
            <boxGeometry args={[0.18, 0.3, 0.04]} />
            <meshStandardMaterial {...mat} />
          </mesh>
        ))}
        <mesh ref={flame} position={[0, -0.75, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.14, 0.45, 12]} />
          <meshBasicMaterial color="#fde68a" transparent opacity={dim ? 0.2 : 0.95} />
        </mesh>
      </group>
      <mesh ref={wave} position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.5, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={2} />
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
          exec
        </span>
      </Html>
    </group>
  );
}
