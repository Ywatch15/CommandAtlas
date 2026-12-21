/* eslint-disable react/no-unknown-property */
'use client';

// DagGraph.jsx — the full interactive 3D Bash DAG.
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { CATEGORIES, COMMANDS, EDGES } from '@/lib/bashDag/commands.js';
import { ancestorsOf, computeLayout, descendantsOf } from '@/lib/bashDag/dag.js';
import { NODE_COMPONENTS } from './nodes/index.js';

const NODE_RADIUS = 0.95;
const UP = new THREE.Vector3(0, 1, 0);
const byId = Object.fromEntries(COMMANDS.map((c) => [c.id, c]));

/* ───────────── one node, smoothly gliding to its layout position ───────────── */
function NodeSlot({ id, target, positions, children }) {
  const group = useRef();
  const targetRef = useRef(target);
  targetRef.current = target;
  const initial = useRef(target).current;

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const [x, y, z] = targetRef.current;
    const k = 1 - Math.exp(-dt * 4);
    g.position.x += (x - g.position.x) * k;
    g.position.y += (y - g.position.y) * k;
    g.position.z += (z - g.position.z) * k;
    positions.current[id] = g.position;
  });

  return (
    <group ref={group} position={initial}>
      {children}
    </group>
  );
}

/* ───────────── one directed edge: tube + arrow head + flowing particles ───────────── */
function Edge({ edge, positions, mode, isLight }) {
  const tube = useRef();
  const arrow = useRef();
  const dot0 = useRef();
  const dot1 = useRef();
  const dots = [dot0, dot1];
  const label = useRef();
  const color = CATEGORIES[byId[edge.from].category].color;
  const tmp = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      s: new THREE.Vector3(),
      e: new THREE.Vector3(),
    }),
    []
  );
  const opacity = mode === 'hot' ? 0.95 : mode === 'dim' ? 0.08 : 0.45;

  useFrame(({ clock }) => {
    const A = positions.current[edge.from];
    const B = positions.current[edge.to];
    if (!A || !B || !tube.current || !arrow.current) return;
    const { a, b, dir, s, e } = tmp;
    a.copy(A);
    b.copy(B);
    dir.subVectors(b, a);
    const len = dir.length();
    if (len < 0.001) return;
    dir.normalize();
    s.copy(a).addScaledVector(dir, NODE_RADIUS);
    e.copy(b).addScaledVector(dir, -NODE_RADIUS);
    const seg = Math.max(0.01, e.distanceTo(s));

    tube.current.position.copy(s).add(e).multiplyScalar(0.5);
    tube.current.quaternion.setFromUnitVectors(UP, dir);
    tube.current.scale.set(mode === 'hot' ? 1.8 : 1, seg, mode === 'hot' ? 1.8 : 1);

    arrow.current.position.copy(e).addScaledVector(dir, -0.14);
    arrow.current.quaternion.setFromUnitVectors(UP, dir);

    const t = clock.elapsedTime * (mode === 'hot' ? 0.6 : 0.3);
    dots.forEach((d, i) => {
      if (!d.current) return;
      const p = (t + i * 0.5) % 1;
      d.current.position.lerpVectors(s, e, p);
      d.current.visible = mode !== 'dim';
    });
    if (label.current) label.current.position.copy(s).add(e).multiplyScalar(0.5);
  });

  return (
    <group>
      <mesh ref={tube}>
        <cylinderGeometry args={[0.018, 0.018, 1, 8]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
      </mesh>
      <mesh ref={arrow}>
        <coneGeometry args={[0.09, 0.28, 12]} />
        <meshBasicMaterial color={color} transparent opacity={Math.min(1, opacity + 0.2)} />
      </mesh>
      {dots.map((r, i) => (
        <mesh key={i} ref={r}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshBasicMaterial color={isLight ? '#0f172a' : '#ffffff'} />
        </mesh>
      ))}
      <group ref={label}>
        {mode === 'hot' && (
          <Html center distanceFactor={10} style={{ pointerEvents: 'none' }}>
            <span
              style={{
                font: '500 11px ui-monospace, monospace',
                color: isLight ? '#0f172a' : '#e2e8f0',
                background: isLight ? 'rgba(255,255,255,.92)' : 'rgba(2,6,23,.8)',
                border: `1px solid ${color}88`,
                padding: '2px 6px',
                borderRadius: 6,
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              {edge.label}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}

/* ───────────── camera framing + orbit controls ───────────── */
function CameraRig({ autoRotate, resetSignal }) {
  const { camera, size } = useThree();
  const controls = useRef();
  const aspect = size.width / size.height;
  const bucket = aspect < 0.8 ? 0 : aspect < 1.5 ? 1 : 2;

  useEffect(() => {
    const dist = [38, 24, 18][bucket];
    camera.position.set(dist * 0.15, dist * 0.2, dist);
    controls.current?.target.set(0, 0, 0);
    controls.current?.update();
  }, [bucket, resetSignal, camera]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={0.7}
      minDistance={6}
      maxDistance={60}
    />
  );
}

/* ───────────── the scene ───────────── */
function Scene({ selected, onSelect, layout, autoRotate, resetSignal, onHover, isLight }) {
  const positions = useRef({});
  const targets = useMemo(() => computeLayout(layout), [layout]);

  const { up, down } = useMemo(() => {
    if (!selected) return { up: null, down: null };
    const a = ancestorsOf(selected);
    const d = descendantsOf(selected);
    a.add(selected);
    d.add(selected);
    return { up: a, down: d };
  }, [selected]);

  const nodeState = (id) => {
    if (!selected) return 'idle';
    if (id === selected) return 'active';
    return up.has(id) || down.has(id) ? 'related' : 'dimmed';
  };
  const edgeMode = (e) => {
    if (!selected) return 'idle';
    const hot = (up.has(e.from) && up.has(e.to)) || (down.has(e.from) && down.has(e.to));
    return hot ? 'hot' : 'dim';
  };

  const bgHex = isLight ? '#e2e8f0' : '#04050c';

  return (
    <>
      <color attach="background" args={[bgHex]} />
      <fog attach="fog" args={[bgHex, 28, 70]} />
      <ambientLight intensity={isLight ? 1.05 : 0.7} />
      <pointLight position={[10, 12, 10]} intensity={isLight ? 140 : 260} color="#c4b5fd" />
      <pointLight position={[-12, -6, -8]} intensity={isLight ? 120 : 200} color="#22d3ee" />
      {!isLight && <Stars radius={80} depth={40} count={1800} factor={3} fade speed={0.6} />}

      {COMMANDS.map((c) => {
        const Node = NODE_COMPONENTS[c.id];
        return (
          <NodeSlot key={c.id} id={c.id} target={targets[c.id]} positions={positions}>
            <Node
              color={CATEGORIES[c.category].color}
              state={nodeState(c.id)}
              onSelect={() => onSelect(c.id === selected ? null : c.id)}
              onHover={(h) => onHover?.(h ? c.id : null)}
            />
          </NodeSlot>
        );
      })}

      {EDGES.map((e) => (
        <Edge
          key={`${e.from}-${e.to}`}
          edge={e}
          positions={positions}
          mode={edgeMode(e)}
          isLight={isLight}
        />
      ))}

      <CameraRig autoRotate={autoRotate} resetSignal={resetSignal} />
    </>
  );
}

export default function DagGraph({
  selected = null,
  onSelect = () => {},
  layout = 'layered',
  autoRotate = true,
  resetSignal = 0,
  onHover,
  isLight = false,
  className,
  style,
}) {
  return (
    <div className={className} style={{ width: '100%', height: '100%', ...style }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 50, near: 0.1, far: 200, position: [2, 4, 18] }}
        onPointerMissed={() => onSelect(null)}
      >
        <Scene
          selected={selected}
          onSelect={onSelect}
          layout={layout}
          autoRotate={autoRotate && !selected}
          resetSignal={resetSignal}
          onHover={onHover}
          isLight={isLight}
        />
      </Canvas>
    </div>
  );
}
