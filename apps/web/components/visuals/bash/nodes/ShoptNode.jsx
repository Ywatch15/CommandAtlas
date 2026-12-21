/* eslint-disable react/no-unknown-property */
'use client';
// ShoptNode.jsx — `shopt`: flip optional behaviours on (-s) and off (-u). A toggle switch whose
// knob slides back and forth and whose track changes colour with the state.
// Props: position, color, state ('idle' | 'active' | 'related' | 'dimmed'), onSelect(), onHover(bool)
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Color } from 'three';

const OFF = new Color('#475569');

export default function ShoptNode({
  position = [0, 0, 0],
  color = '#22d3ee',
  state = 'idle',
  onSelect,
  onHover,
}) {
  const root = useRef();
  const knob = useRef();
  const track = useRef();
  const hovered = useRef(false);
  const on = useRef(new Color(color));
  const active = state === 'active';
  const dim = state === 'dimmed';

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = active ? 1.35 : hovered.current ? 1.18 : 1;
    root.current.scale.setScalar(
      root.current.scale.x + (target - root.current.scale.x) * Math.min(1, dt * 8)
    );
    root.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    // smooth square-ish wave: 0 = -u (off) … 1 = -s (on)
    const k = 0.5 + 0.5 * Math.tanh(Math.sin(t * 1.6) * 3);
    knob.current.position.x = -0.38 + k * 0.76;
    track.current.material.color.copy(OFF).lerp(on.current, k);
    track.current.material.emissive.copy(OFF).lerp(on.current, k);
  });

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
      <mesh ref={track} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.3, 0.8, 8, 20]} />
        <meshStandardMaterial
          emissiveIntensity={active ? 0.8 : 0.4}
          metalness={0.2}
          roughness={0.4}
          transparent
          opacity={dim ? 0.18 : 1}
        />
      </mesh>
      <mesh ref={knob} position={[0, 0, 0.1]}>
        <sphereGeometry args={[0.28, 24, 24]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={0.25}
          transparent
          opacity={dim ? 0.18 : 1}
        />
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
          shopt
        </span>
      </Html>
    </group>
  );
}
