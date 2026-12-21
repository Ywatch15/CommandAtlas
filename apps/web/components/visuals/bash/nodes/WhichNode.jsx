/* eslint-disable react/no-unknown-property */
'use client';
// WhichNode.jsx — `which`: hunt down an executable on $PATH. A magnifying glass that sweeps
// back and forth over the ground.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function WhichNode({
  position = [0, 0, 0],
  color = '#fbbf24',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const glass = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    glass.current.position.x = Math.sin(t * 1.3) * 0.45;
    glass.current.position.y = Math.sin(t * 2.6) * 0.1;
    glass.current.rotation.z = Math.sin(t * 1.3) * 0.2;
  });

  const mat = {
    color,
    emissive: color,
    emissiveIntensity: active ? 0.9 : 0.4,
    metalness: 0.5,
    roughness: 0.25,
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
      {/* $PATH entries */}
      {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => (
        <mesh key={i} position={[x, -0.55, 0]}>
          <boxGeometry args={[0.24, 0.06, 0.5]} />
          <meshStandardMaterial {...mat} emissiveIntensity={0.25} />
        </mesh>
      ))}
      <group ref={glass}>
        <mesh>
          <torusGeometry args={[0.38, 0.07, 14, 40]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.37, 32]} />
          <meshStandardMaterial
            color={color}
            transparent
            opacity={dim ? 0.04 : 0.18}
            depthWrite={false}
            side={2}
          />
        </mesh>
        <mesh position={[0.36, -0.46, 0]} rotation={[0, 0, Math.PI / 4]}>
          <cylinderGeometry args={[0.06, 0.07, 0.55, 12]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      </group>
      <Html center position={[0, -1.0, 0]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <span
          style={{
            font: '600 14px ui-monospace, monospace',
            color: '#fff',
            opacity: dim ? 0.3 : 1,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${color}`,
          }}
        >
          which
        </span>
      </Html>
    </group>
  );
}
