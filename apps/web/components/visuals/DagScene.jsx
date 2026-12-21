/* eslint-disable react/no-unknown-property */
'use client';

// DagScene.jsx — the 3D renderer. Pure react-three-fiber, no app-specific code.
import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { LANE_COLORS, KIND_COLORS, STATE_COLORS, REF_COLORS } from '@/lib/gitDag/helpers.js';

const SX = 2.1; // spacing along X (commit columns)
const SZ = 2.0; // spacing along Z (branch lanes)
const SY = 2.3; // spacing along Y (layers)

const LAYER_COLORS = {
  2: '#a78bfa',
  1: '#2dd4bf',
  0: '#38bdf8',
  '-1': '#34d399',
  '-2': '#fb923c',
};

const LIGHT_LAYER_COLORS = {
  2: '#6d28d9',
  1: '#0f766e',
  0: '#0369a1',
  '-1': '#047857',
  '-2': '#c2410c',
};

/* ---------------------------------------------------------------- prepare */

function resolveAcross(maps, key) {
  return maps.map((m, i) => {
    if (m.has(key)) return { def: m.get(key), visible: true };
    for (let j = i - 1; j >= 0; j--)
      if (maps[j].has(key)) return { def: maps[j].get(key), visible: false };
    for (let j = i + 1; j < maps.length; j++)
      if (maps[j].has(key)) return { def: maps[j].get(key), visible: false };
    return null;
  });
}

function prepare(scenario) {
  const steps = scenario.steps;
  const nodeMaps = steps.map((s) => new Map(s.nodes.map((n) => [n.id, n])));
  const nodeIds = [...new Set(steps.flatMap((s) => s.nodes.map((n) => n.id)))];
  const nodes = nodeIds.map((id) => ({ id, rows: resolveAcross(nodeMaps, id) }));

  const edgeMaps = steps.map((s) => {
    const m = new Map();
    s.nodes.forEach((n) => {
      (n.parents || []).forEach((p) => {
        m.set(`p:${n.id}>${p}`, { key: `p:${n.id}>${p}`, from: n.id, to: p, type: 'parent' });
      });
      (n.links || []).forEach((l) => {
        const o = typeof l === 'string' ? { to: l } : l;
        m.set(`l:${n.id}>${o.to}`, {
          key: `l:${n.id}>${o.to}`,
          from: n.id,
          to: o.to,
          type: 'link',
          label: o.label,
          color: o.color,
        });
      });
    });
    return m;
  });
  const edgeKeys = [...new Set(edgeMaps.flatMap((m) => [...m.keys()]))];
  const edges = edgeKeys.map((key) => ({ key, rows: resolveAcross(edgeMaps, key) }));

  const refMaps = steps.map((s) => {
    const count = {};
    const m = new Map();
    (s.refs || []).forEach((r) => {
      const idx = count[r.at] || 0;
      count[r.at] = idx + 1;
      m.set(r.id, { ...r, idx });
    });
    return m;
  });
  const refIds = [...new Set(steps.flatMap((s) => (s.refs || []).map((r) => r.id)))];
  const refs = refIds.map((id) => ({ id, rows: resolveAcross(refMaps, id) }));

  const all = steps.flatMap((s) => s.nodes);
  const min = (k) => Math.min(...all.map((n) => n[k]));
  const max = (k) => Math.max(...all.map((n) => n[k]));
  const center = {
    x: (min('col') + max('col')) / 2,
    z: (min('lane') + max('lane')) / 2,
    y: (min('layer') + max('layer')) / 2,
  };
  const spanX = (max('col') - min('col') + 3) * SX;
  const spanZ = (max('lane') - min('lane') + 3) * SZ;
  const layers = [...new Set(all.map((n) => n.layer))].sort((a, b) => b - a);
  return { nodes, edges, refs, center, spanX, spanZ, layers };
}

const toWorld = (n, c) =>
  new THREE.Vector3((n.col - c.x) * SX, (n.layer - c.y) * SY, (n.lane - c.z) * SZ);

function nodeColor(def) {
  if (def.state && STATE_COLORS[def.state]) return STATE_COLORS[def.state];
  if (def.color) return def.color;
  if (def.kind === 'commit') {
    if (def.remote) return KIND_COLORS.remote;
    const n = LANE_COLORS.length;
    return LANE_COLORS[((Math.round(def.lane) % n) + n) % n];
  }
  return KIND_COLORS[def.kind] || '#ffffff';
}

/* ------------------------------------------------------------------- Node */

function Geometry({ kind }) {
  switch (kind) {
    case 'commit':
      return <sphereGeometry args={[0.42, 32, 24]} />;
    case 'stash':
      return <octahedronGeometry args={[0.55]} />;
    case 'note':
      return <dodecahedronGeometry args={[0.46]} />;
    default:
      return <boxGeometry args={[0.8, 0.5, 0.8]} />;
  }
}

function Node({ row, center, registry, onHover, isLight }) {
  const { def, visible } = row;
  const group = useRef();
  const mat = useRef();
  const ring = useRef();
  const ringMat = useRef();
  const label = useRef();
  const st = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      scale: 0,
      color: new THREE.Color(),
      init: false,
      was: false,
      op: 1,
      ring: 0,
    }),
    []
  );
  registry.current.set(def.id, st);
  const target = useMemo(() => toWorld(def, center), [def, center]);
  const targetColor = useMemo(() => new THREE.Color(nodeColor(def)), [def]);
  const dim = def.state === 'dim';

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const k = 1 - Math.exp(-5 * dt);
    if (!st.init) {
      st.pos.copy(target);
      st.color.copy(targetColor);
      st.init = true;
    }
    if (visible && !st.was) {
      const src = def.from && registry.current.get(def.from);
      if (src) st.pos.copy(src.pos);
      st.scale = 0.001;
    }
    st.was = visible;
    st.pos.lerp(target, k);
    st.scale += ((visible ? (def.size ?? 1) : 0) - st.scale) * k * 1.3;
    st.color.lerp(targetColor, k);
    st.op += ((dim ? 0.25 : 1) - st.op) * k;

    const g = group.current;
    if (!g) return;
    g.position.copy(st.pos);
    g.scale.setScalar(Math.max(st.scale, 0.0001));
    g.visible = st.scale > 0.01;
    mat.current.color.copy(st.color);
    mat.current.emissive.copy(st.color);
    mat.current.opacity = st.op;

    const t = state.clock.elapsedTime;
    const wantRing = def.hl || def.state === 'test' ? 1 : 0;
    st.ring += (wantRing - st.ring) * k;
    ring.current.scale.setScalar(Math.max(st.ring, 0.0001) * (1 + 0.07 * Math.sin(t * 4)));
    ring.current.rotation.y = t * 1.5;
    ringMat.current.color.copy(st.color);
    if (label.current)
      label.current.style.opacity = String(Math.min(1, st.scale) * (dim ? 0.45 : 1));
  });

  return (
    <group ref={group}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover?.(def);
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHover?.(null);
        }}
      >
        <Geometry kind={def.kind} />
        <meshStandardMaterial
          ref={mat}
          transparent
          roughness={0.35}
          metalness={0.15}
          emissiveIntensity={0.4}
          wireframe={def.kind === 'untracked'}
        />
      </mesh>
      {def.remote && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.025, 8, 48]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.8} />
        </mesh>
      )}
      <mesh ref={ring} rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[0.8, 0.04, 12, 56]} />
        <meshBasicMaterial ref={ringMat} transparent opacity={0.9} />
      </mesh>
      <Html
        center
        position={[0, -0.88, 0]}
        distanceFactor={14}
        pointerEvents="none"
        zIndexRange={[20, 0]}
      >
        <div
          ref={label}
          style={{
            whiteSpace: 'pre',
            textAlign: 'center',
            font: '600 12px/1.25 ui-monospace, SFMono-Regular, Menlo, monospace',
            color: isLight ? '#0f172a' : '#e2e8f0',
            textShadow: isLight
              ? '0 1px 4px rgba(255,255,255,.95), 0 0 2px #fff'
              : '0 1px 6px #000, 0 0 2px #000',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        >
          {def.label ?? def.id}
        </div>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------- Edge */

const DASHES = 14;

function Edge({ row, registry, isLight }) {
  const { def, visible } = row;
  const link = def.type === 'link';
  const group = useRef();
  const labelGroup = useRef();
  const labelEl = useRef();
  const st = useMemo(() => ({ op: 0 }), []);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    []
  );
  const tmp = useMemo(
    () => ({
      d: new THREE.Vector3(),
      s: new THREE.Vector3(),
      e: new THREE.Vector3(),
      b: new THREE.Vector3(),
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    []
  );
  const color =
    def.color ?? (link ? (isLight ? '#0284c7' : '#22d3ee') : isLight ? '#64748b' : '#8ea4c8');

  useFrame((_, dtRaw) => {
    const g = group.current;
    const A = registry.current.get(def.from);
    const B = registry.current.get(def.to);
    if (!g || !A || !B) return;
    const k = 1 - Math.exp(-6 * Math.min(dtRaw, 0.05));
    const want = visible ? Math.min(A.scale, B.scale, 1) : 0;
    st.op += (want - st.op) * k;
    const show = st.op > 0.02;
    g.visible = show;
    if (labelGroup.current) labelGroup.current.visible = show;
    if (!show) return;

    const { d, s, e, b, p, q, up } = tmp;
    d.subVectors(B.pos, A.pos);
    const len = d.length();
    if (len < 0.01) {
      g.visible = false;
      return;
    }
    d.divideScalar(len);
    s.copy(A.pos).addScaledVector(d, 0.5 * A.scale);
    e.copy(B.pos).addScaledVector(d, -0.5 * B.scale);
    b.copy(e).addScaledVector(d, -0.3);
    const lineLen = s.distanceTo(b);
    q.setFromUnitVectors(up, d);
    mat.color.set(color);
    mat.opacity = st.op * (link ? 0.95 : 0.7);

    const kids = g.children;
    const cone = kids[kids.length - 1];
    cone.position.copy(e).addScaledVector(d, -0.15);
    cone.quaternion.copy(q);
    cone.visible = lineLen > 0.02;
    if (link) {
      for (let i = 0; i < DASHES; i++) {
        const m = kids[i];
        const t = (i + 0.5) / DASHES;
        m.position.lerpVectors(s, b, t);
        m.quaternion.copy(q);
        m.scale.set(1, (lineLen / DASHES) * 0.55, 1);
        m.visible = lineLen > 0.3;
      }
    } else {
      const m = kids[0];
      p.addVectors(s, b).multiplyScalar(0.5);
      m.position.copy(p);
      m.quaternion.copy(q);
      m.scale.set(1, Math.max(lineLen, 0.001), 1);
    }
    if (labelGroup.current) {
      labelGroup.current.position.addVectors(A.pos, B.pos).multiplyScalar(0.5);
      labelGroup.current.position.y += 0.28;
      if (labelEl.current) labelEl.current.style.opacity = String(st.op);
    }
  });

  return (
    <>
      <group ref={group} visible={false}>
        {link ? (
          Array.from({ length: DASHES }, (_, i) => (
            <mesh key={i} material={mat}>
              <cylinderGeometry args={[0.028, 0.028, 1, 6]} />
            </mesh>
          ))
        ) : (
          <mesh material={mat}>
            <cylinderGeometry args={[0.03, 0.03, 1, 8]} />
          </mesh>
        )}
        <mesh material={mat}>
          <coneGeometry args={[0.1, 0.3, 12]} />
        </mesh>
      </group>
      {def.label && (
        <group ref={labelGroup} visible={false}>
          <Html center distanceFactor={14} pointerEvents="none" zIndexRange={[30, 0]}>
            <div
              ref={labelEl}
              style={{
                whiteSpace: 'nowrap',
                font: '600 11px ui-monospace, SFMono-Regular, Menlo, monospace',
                color: isLight ? '#0c4a6e' : '#a5f3fc',
                background: isLight ? 'rgba(224,242,254,.92)' : 'rgba(8,47,73,.85)',
                border: isLight ? '1px solid rgba(2,132,199,.45)' : '1px solid rgba(34,211,238,.5)',
                padding: '2px 7px',
                borderRadius: 999,
                pointerEvents: 'none',
              }}
            >
              {def.label}
            </div>
          </Html>
        </group>
      )}
    </>
  );
}

/* ----------------------------------------------------------------- RefTag */

function RefTag({ row, registry }) {
  const { def, visible } = row;
  const group = useRef();
  const el = useRef();
  const st = useMemo(() => ({ pos: new THREE.Vector3(), y: 0, op: 0, init: false }), []);
  const color = REF_COLORS[def.kind] || REF_COLORS.info;

  useFrame((_, dtRaw) => {
    const n = registry.current.get(def.at);
    const g = group.current;
    if (!g || !n) return;
    const k = 1 - Math.exp(-6 * Math.min(dtRaw, 0.05));
    if (!st.init || (!visible && st.op < 0.03)) {
      st.pos.copy(n.pos);
      st.y = def.idx;
      st.init = true;
    }
    st.pos.lerp(n.pos, k);
    st.y += (def.idx - st.y) * k;
    g.position.set(st.pos.x, st.pos.y + 1.0 + st.y * 0.4, st.pos.z);
    st.op += ((visible ? Math.min(1, n.scale) : 0) - st.op) * k;
    if (el.current) el.current.style.opacity = String(st.op);
    g.visible = st.op > 0.01;
  });

  const isHead = def.kind === 'head';
  return (
    <group ref={group} visible={false}>
      <Html center distanceFactor={14} pointerEvents="none" zIndexRange={[40, 0]}>
        <div
          ref={el}
          style={{
            whiteSpace: 'nowrap',
            font: '700 11px ui-monospace, SFMono-Regular, Menlo, monospace',
            color: isHead ? '#fff' : '#06121f',
            background: color,
            padding: '2px 9px',
            borderRadius: isHead ? 6 : 999,
            boxShadow: `0 0 14px ${color}88`,
            border: isHead ? '1px solid #fff8' : 'none',
            pointerEvents: 'none',
          }}
        >
          {def.kind === 'tag' ? '◆ ' : ''}
          {def.name}
        </div>
      </Html>
    </group>
  );
}

/* ----------------------------------------------------------- Layer planes */

function LayerPlane({ layer, size, center, name, isLight }) {
  const y = (layer - center.y) * SY - 0.95;
  const color = (isLight ? LIGHT_LAYER_COLORS : LAYER_COLORS)[layer] || '#94a3b8';
  const border = useMemo(
    () => new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size)),
    [size]
  );
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isLight ? 0.065 : 0.045}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <lineSegments rotation={[-Math.PI / 2, 0, 0]} geometry={border}>
        <lineBasicMaterial color={color} transparent opacity={isLight ? 0.5 : 0.4} />
      </lineSegments>
      <gridHelper
        args={[size, Math.round(size / 1.5), color, color]}
        ref={(g) => {
          if (g) {
            g.material.transparent = true;
            g.material.opacity = isLight ? 0.16 : 0.1;
            g.material.depthWrite = false;
          }
        }}
      />
      <Html
        position={[-size / 2 + 0.2, 0.05, size / 2 - 0.1]}
        pointerEvents="none"
        zIndexRange={[5, 0]}
        distanceFactor={14}
      >
        <div
          style={{
            whiteSpace: 'nowrap',
            font: '600 10px ui-monospace, Menlo, monospace',
            letterSpacing: '.14em',
            textTransform: 'uppercase',
            color,
            opacity: 0.9,
            pointerEvents: 'none',
          }}
        >
          {name}
        </div>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------ Scene */

function World({ data, scenario, stepIndex, onHover, autoRotate, isLight }) {
  const registry = useRef(new Map());
  const names = scenario.layers || {};
  const size = Math.max(data.spanX, data.spanZ, 9);
  return (
    <>
      <ambientLight intensity={isLight ? 1.05 : 0.8} />
      <directionalLight position={[6, 12, 8]} intensity={isLight ? 1.15 : 1.4} />
      <pointLight position={[-8, 4, -6]} intensity={isLight ? 14 : 30} color="#7c3aed" />
      <pointLight position={[8, -2, 6]} intensity={isLight ? 14 : 25} color="#0ea5e9" />
      <fog attach="fog" args={[isLight ? '#e2e8f0' : '#050912', size * 1.2, size * 4]} />
      {data.layers.map((l) => (
        <LayerPlane
          key={l}
          layer={l}
          size={size}
          center={data.center}
          isLight={isLight}
          name={
            names[l] ??
            names[String(l)] ??
            {
              2: 'layer 2',
              1: 'remote (origin)',
              0: 'repository · commit graph',
              '-1': 'index · staging area',
              '-2': 'working tree',
            }[l]
          }
        />
      ))}
      {data.nodes.map((n) => (
        <Node
          key={n.id}
          row={n.rows[stepIndex]}
          center={data.center}
          registry={registry}
          onHover={onHover}
          isLight={isLight}
        />
      ))}
      {data.edges.map((e) => (
        <Edge key={e.key} row={e.rows[stepIndex]} registry={registry} isLight={isLight} />
      ))}
      {data.refs.map((r) => (
        <RefTag key={r.id} row={r.rows[stepIndex]} registry={registry} />
      ))}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        minDistance={5}
        maxDistance={size * 3}
        maxPolarAngle={Math.PI * 0.92}
      />
    </>
  );
}

export default function DagScene({
  scenario,
  stepIndex = 0,
  autoRotate = false,
  onHover,
  isLight = false,
}) {
  const data = useMemo(() => prepare(scenario), [scenario]);
  const dist = Math.max(12, data.spanX * 0.62 + 5, data.spanZ * 0.5 + 6);
  return (
    <Canvas
      key={scenario.id}
      dpr={[1, 2]}
      camera={{ position: [dist * 0.12, dist * 0.4, dist * 0.92], fov: 45, near: 0.1, far: 400 }}
      style={{ width: '100%', height: '100%' }}
    >
      <World
        data={data}
        scenario={scenario}
        stepIndex={stepIndex}
        onHover={onHover}
        autoRotate={autoRotate}
        isLight={isLight}
      />
    </Canvas>
  );
}
