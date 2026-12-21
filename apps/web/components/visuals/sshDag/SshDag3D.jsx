/* eslint-disable react/no-unknown-property */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { GRAPH } from '@/lib/sshDag/graph.js';
import { CATEGORIES } from '@/lib/sshDag/tools/categories.js';

const NODE_BASE = 0.5;

/* ---------- graph helpers --------------------------------------------- */
function related(id) {
  const anc = new Set();
  const desc = new Set();
  const up = (n) =>
    GRAPH.edges
      .filter((e) => e.to === n)
      .forEach((e) => {
        if (!anc.has(e.from)) {
          anc.add(e.from);
          up(e.from);
        }
      });
  const down = (n) =>
    GRAPH.edges
      .filter((e) => e.from === n)
      .forEach((e) => {
        if (!desc.has(e.to)) {
          desc.add(e.to);
          down(e.to);
        }
      });
  up(id);
  down(id);
  return { anc, desc };
}

const nodeRadius = (n) => {
  const deg = GRAPH.edges.filter((e) => e.from === n.id || e.to === n.id).length;
  return NODE_BASE + Math.min(deg, 5) * 0.06;
};

/* ---------- Node ------------------------------------------------------- */
function Node({ node, state, onHover, onSelect, isLight }) {
  const group = useRef();
  const core = useRef();
  const shell = useRef();
  const ring = useRef();
  const color = CATEGORIES[node.category].color;
  const r = nodeRadius(node);
  const { hovered, selected, dim } = state;

  useFrame((s, dt) => {
    if (!group.current || !core.current || !shell.current) return;
    const target = hovered ? 1.28 : selected ? 1.15 : 1;
    group.current.scale.lerp(new THREE.Vector3(target, target, target), Math.min(1, dt * 9));
    core.current.rotation.y += dt * 0.4;
    core.current.rotation.x += dt * 0.15;
    shell.current.rotation.y -= dt * 0.25;
    const m = core.current.material;
    const goal = hovered ? 1.4 : selected ? 1.0 : dim ? 0.08 : 0.5;
    m.emissiveIntensity += (goal - m.emissiveIntensity) * Math.min(1, dt * 8);
    m.opacity += ((dim ? 0.35 : 1) - m.opacity) * Math.min(1, dt * 8);
    if (ring.current) {
      ring.current.rotation.z += dt * 0.9;
      ring.current.rotation.x = Math.PI / 2 + Math.sin(s.clock.elapsedTime) * 0.25;
    }
  });

  return (
    <group ref={group} position={node.position}>
      <mesh
        ref={core}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(node.id);
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id);
        }}
      >
        <icosahedronGeometry args={[r, 1]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          roughness={0.25}
          metalness={0.55}
          flatShading
          transparent
        />
      </mesh>
      <mesh ref={shell}>
        <icosahedronGeometry args={[r * 1.35, 1]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={dim ? 0.05 : hovered || selected ? 0.5 : 0.22}
        />
      </mesh>
      {selected && (
        <mesh ref={ring}>
          <torusGeometry args={[r * 1.9, 0.025, 8, 80]} />
          <meshBasicMaterial color={isLight ? '#0f172a' : '#ffffff'} />
        </mesh>
      )}
      <Html
        center
        position={[0, -(r * 1.9 + 0.2), 0]}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[20, 0]}
      >
        <div
          className="select-none whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[12px] font-semibold backdrop-blur-sm transition-opacity"
          style={{
            color: isLight ? '#0f172a' : '#fff',
            background: isLight ? 'rgba(255,255,255,0.88)' : 'rgba(5,8,22,0.72)',
            borderColor: color + (hovered || selected ? 'ff' : '55'),
            opacity: dim ? 0.3 : 1,
            boxShadow: hovered || selected ? `0 0 18px ${color}88` : 'none',
            pointerEvents: 'none',
          }}
        >
          {node.label}
        </div>
      </Html>
    </group>
  );
}

/* ---------- Edge ------------------------------------------------------- */
function Edge({ edge, active, dim, showLabel, isLight }) {
  const from = GRAPH.nodes.find((n) => n.id === edge.from);
  const to = GRAPH.nodes.find((n) => n.id === edge.to);
  const color = CATEGORIES[from.category].color;
  const orbs = useRef([]);

  const { curve, points, arrowPos, arrowQuat, mid } = useMemo(() => {
    const p0 = new THREE.Vector3(...from.position);
    const p1 = new THREE.Vector3(...to.position);
    const dir = p1.clone().sub(p0).normalize();
    const len = p0.distanceTo(p1);
    const start = p0.clone().add(dir.clone().multiplyScalar(nodeRadius(from) * 1.4));
    const end = p1.clone().sub(dir.clone().multiplyScalar(nodeRadius(to) * 1.4 + 0.28));
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
    if (side.lengthSq() < 0.05) side.set(0, 1, 0);
    side.normalize().multiplyScalar(len * 0.1);
    const control = start.clone().add(end).multiplyScalar(0.5).add(side);
    const c = new THREE.QuadraticBezierCurve3(start, control, end);
    const tangent = c.getTangent(1).normalize();
    const aPos = end.clone().add(tangent.clone().multiplyScalar(0.14));
    const aQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    return {
      curve: c,
      points: c.getPoints(48),
      arrowPos: aPos,
      arrowQuat: aQuat,
      mid: c.getPoint(0.5),
    };
  }, [from, to]);

  useFrame((s) => {
    const speed = active ? 0.28 : 0.1;
    orbs.current.forEach((m, i) => {
      if (!m) return;
      const t = (s.clock.elapsedTime * speed + i / orbs.current.length) % 1;
      m.position.copy(curve.getPoint(t));
      const k = Math.sin(t * Math.PI);
      m.scale.setScalar(0.5 + k * 0.7);
    });
  });

  const opacity = dim ? 0.06 : active ? 0.95 : 0.35;
  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={active ? 2.4 : 1.2}
        transparent
        opacity={opacity}
      />
      <mesh position={arrowPos} quaternion={arrowQuat}>
        <coneGeometry args={[0.1, 0.28, 12]} />
        <meshBasicMaterial color={color} transparent opacity={Math.min(1, opacity + 0.1)} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            orbs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshBasicMaterial
            color={isLight ? '#0f172a' : '#ffffff'}
            transparent
            opacity={dim ? 0.05 : active ? 1 : 0.5}
          />
        </mesh>
      ))}
      {showLabel && (
        <Html center position={mid} style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
          <div
            className="whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-medium"
            style={{
              background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(5,8,22,0.85)',
              color: isLight ? '#0f172a' : color,
              border: `1px solid ${color}88`,
              pointerEvents: 'none',
            }}
          >
            {edge.label}
          </div>
        </Html>
      )}
    </group>
  );
}

/* ---------- Layer guides ---------------------------------------------- */
function LayerGuides({ isLight }) {
  const xs = useMemo(
    () => [...new Set(GRAPH.nodes.map((n) => n.position[0]))].sort((a, b) => a - b),
    []
  );
  return (
    <>
      {xs.map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <ringGeometry args={[4.5, 4.52, 96]} />
            <meshBasicMaterial
              color={isLight ? '#6366f1' : '#6366f1'}
              transparent
              opacity={isLight ? 0.25 : 0.18}
              side={THREE.DoubleSide}
            />
          </mesh>
          <Html
            center
            position={[0, -5.1, 0]}
            style={{ pointerEvents: 'none' }}
            zIndexRange={[5, 0]}
          >
            <div
              className={`select-none whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.25em] ${
                isLight ? 'text-slate-600' : 'text-indigo-300/50'
              }`}
              style={{ pointerEvents: 'none' }}
            >
              layer {i}
            </div>
          </Html>
        </group>
      ))}
    </>
  );
}

/* ---------- Scene ------------------------------------------------------ */
function Scene({ selectedId, onSelect, autoRotate, filter, isLight }) {
  const [hoverId, setHoverId] = useState(null);
  const focus = hoverId ?? selectedId;
  const rel = useMemo(() => (focus ? related(focus) : null), [focus]);

  useEffect(() => {
    document.body.style.cursor = hoverId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoverId]);

  const nodeDim = (n) => {
    if (filter && n.category !== filter) return true;
    if (!focus) return false;
    return !(n.id === focus || rel.anc.has(n.id) || rel.desc.has(n.id));
  };
  const edgeState = (e) => {
    if (!focus) {
      const catOf = (id) => GRAPH.nodes.find((n) => n.id === id).category;
      return {
        active: false,
        dim: Boolean(filter) && catOf(e.from) !== filter && catOf(e.to) !== filter,
      };
    }
    const upstream = e.to === focus || rel.anc.has(e.to);
    const downstream = e.from === focus || rel.desc.has(e.from);
    const active = upstream || downstream;
    return { active, dim: !active };
  };

  const bg = isLight ? '#e2e8f0' : '#050816';

  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 18, 46]} />
      <ambientLight intensity={isLight ? 1.05 : 0.55} />
      <pointLight position={[0, 8, 8]} intensity={isLight ? 60 : 90} color="#a5b4fc" />
      <pointLight position={[-10, -4, -6]} intensity={isLight ? 35 : 50} color="#22d3ee" />
      <pointLight position={[10, 3, -6]} intensity={isLight ? 35 : 50} color="#e879f9" />
      {!isLight && <Stars radius={60} depth={40} count={2500} factor={3} fade speed={0.6} />}

      <LayerGuides isLight={isLight} />

      {GRAPH.edges.map((e) => {
        const st = edgeState(e);
        return (
          <Edge
            key={e.id}
            edge={e}
            active={st.active}
            dim={st.dim}
            showLabel={st.active && Boolean(focus) && (e.from === focus || e.to === focus)}
            isLight={isLight}
          />
        );
      })}
      {GRAPH.nodes.map((n) => (
        <Node
          key={n.id}
          node={n}
          state={{ hovered: hoverId === n.id, selected: selectedId === n.id, dim: nodeDim(n) }}
          onHover={setHoverId}
          onSelect={(id) => onSelect(id === selectedId ? null : id)}
          isLight={isLight}
        />
      ))}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate && !hoverId}
        autoRotateSpeed={0.55}
        minDistance={7}
        maxDistance={34}
        enablePan={false}
      />
    </>
  );
}

/* ---------- Public component ------------------------------------------ */
export default function SshDag3D({
  selectedId: controlledId,
  onSelect,
  autoRotate = true,
  filter = null,
  isLight = false,
  className = 'h-[600px] w-full',
}) {
  const [internalId, setInternalId] = useState(null);
  const selectedId = controlledId !== undefined ? controlledId : internalId;
  const handleSelect = (id) => {
    setInternalId(id);
    onSelect?.(id);
  };

  return (
    <div className={className}>
      <Canvas
        camera={{ position: [-2, 6, 19], fov: 48 }}
        dpr={[1, 2]}
        onPointerMissed={() => handleSelect(null)}
      >
        <Scene
          selectedId={selectedId}
          onSelect={handleSelect}
          autoRotate={autoRotate}
          filter={filter}
          isLight={isLight}
        />
      </Canvas>
    </div>
  );
}
