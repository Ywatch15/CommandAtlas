/* eslint-disable react/no-unknown-property */
'use client';
// PwdNode.jsx — `pwd`: "where am I?" A map pin that bobs while a ripple spreads on the ground.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export default function PwdNode({
  position = [0, 0, 0],
  color = '#34d399',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const pin = useRef();
  const ripple = useRef();
  const hovered = useRef(false);
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    pin.current.position.y = 0.35 + Math.abs(Math.sin(t * 2.2)) * 0.2;
    pin.current.rotation.y = t * 0.8;
    const p = (t * 0.7) % 1;
    ripple.current.scale.setScalar(0.3 + p * 1.6);
    ripple.current.material.opacity = (1 - p) * (dim ? 0.1 : 0.7);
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
      <group ref={pin}>
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.32, 24, 24]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        <mesh position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.26, 0.6, 24]} />
          <meshStandardMaterial {...mat} />
        </mesh>
        <mesh position={[0, 0.3, 0.2]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color="#fff" transparent opacity={dim ? 0.2 : 1} />
        </mesh>
      </group>
      <mesh ref={ripple} position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.5, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} side={2} />
      </mesh>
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
          pwd
        </span>
      </Html>
    </group>
  );
}
