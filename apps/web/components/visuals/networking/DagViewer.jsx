/* eslint-disable react/no-unknown-property */
'use client';

// DagViewer.jsx
// Reusable, interactive 3D DAG viewer for the Networking DAG suite.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import { computeLayout, related } from '@/lib/networkingDag/layout.js';

export const KINDS = {
  cmd: { label: 'Command / input', color: '#22d3ee' },
  kernel: { label: 'Kernel / process', color: '#a78bfa' },
  net: { label: 'Network / protocol', color: '#fbbf24' },
  remote: { label: 'Remote host', color: '#f472b6' },
  out: { label: 'Output / result', color: '#34d399' },
  hub: { label: 'Group', color: '#e2e8f0' },
};

const nodeKind = (n) => (KINDS[n.kind] ? n.kind : 'kernel');
const nodeColor = (n) => n.color || KINDS[nodeKind(n)].color;
const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------------ */
/*  3D pieces                                                          */
/* ------------------------------------------------------------------ */

function Shape({ kind }) {
  switch (kind) {
    case 'cmd':
      return <boxGeometry args={[1.1, 1.1, 1.1]} />;
    case 'net':
      return <torusKnotGeometry args={[0.45, 0.16, 80, 10]} />;
    case 'remote':
      return <dodecahedronGeometry args={[0.75]} />;
    case 'out':
      return <sphereGeometry args={[0.7, 32, 32]} />;
    case 'hub':
      return <octahedronGeometry args={[0.95]} />;
    default:
      return <icosahedronGeometry args={[0.75, 1]} />;
  }
}

function GraphNode({
  node,
  pos,
  layer,
  timeRef,
  hl,
  selected,
  hovered,
  dimmed,
  isLight,
  onOver,
  onOut,
  onClick,
  onDown,
}) {
  const group = useRef(null);
  const mesh = useRef(null);
  const mat = useRef(null);
  const ring = useRef(null);
  const kind = nodeKind(node);
  const color = nodeColor(node);

  useFrame((_, dt) => {
    if (!group.current || !mat.current || !mesh.current) return;
    const since = timeRef.current - layer;
    const glow = since < 0 ? 0 : Math.max(0.15, 1 - since * 0.45);
    const target = 0.12 + glow * 0.75 + (hl ? 0.45 : 0) + (hovered ? 0.4 : 0);
    mat.current.emissiveIntensity += (target - mat.current.emissiveIntensity) * Math.min(1, dt * 8);
    const s = hovered ? 1.3 : selected ? 1.18 : 1;
    const cur = group.current.scale.x;
    group.current.scale.setScalar(cur + (s - cur) * Math.min(1, dt * 10));
    mesh.current.rotation.y += dt * 0.5;
    mesh.current.rotation.x += dt * 0.15;
    if (ring.current) ring.current.rotation.z += dt * 1.4;
  });

  return (
    <group
      ref={group}
      position={pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        onOver();
        document.body.style.cursor = 'grab';
      }}
      onPointerOut={() => {
        onOut();
        document.body.style.cursor = '';
      }}
      onPointerDown={(e) => {
        document.body.style.cursor = 'grabbing';
        onDown(e);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 4) return;
        onClick();
      }}
    >
      <mesh ref={mesh}>
        <Shape kind={kind} />
        <meshStandardMaterial
          ref={mat}
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
          roughness={0.3}
          metalness={0.45}
          transparent
          opacity={dimmed ? 0.16 : 1}
        />
      </mesh>
      {selected && (
        <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.2, 0.03, 8, 64]} />
          <meshBasicMaterial color={isLight ? '#0f172a' : '#ffffff'} />
        </mesh>
      )}
      <Html position={[0, -1.2, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            transition: 'opacity .25s',
            opacity: dimmed ? 0.22 : 1,
            maxWidth: 150,
            width: 'max-content',
            textAlign: 'center',
            padding: '2px 7px',
            borderRadius: 6,
            fontSize: 11,
            lineHeight: 1.25,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            color: isLight ? '#0f172a' : '#e2e8f0',
            background: isLight ? 'rgba(255,255,255,.92)' : 'rgba(5,7,13,.72)',
            border: `1px solid ${color}${isLight ? 'aa' : '55'}`,
            whiteSpace: 'normal',
          }}
        >
          {node.label}
        </div>
      </Html>
    </group>
  );
}

function GraphEdge({ edge, a, b, la, lb, color, timeRef, hl, dimmed, isLight }) {
  const packet = useRef(null);
  const label = useRef(null);

  const curve = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const mid = A.clone().add(B).multiplyScalar(0.5);
    const len = A.distanceTo(B);
    mid.y += Math.min(len * 0.16, 2.6) * (lb - la > 1 ? 1.7 : 1);
    if (lb - la > 1) mid.z += 1.2;
    return new THREE.QuadraticBezierCurve3(A, mid, B);
  }, [a, b, la, lb]);

  const points = useMemo(() => curve.getPoints(36), [curve]);
  const arrow = useMemo(() => {
    const t = 0.84;
    return {
      pos: curve.getPoint(t),
      quat: new THREE.Quaternion().setFromUnitVectors(UP, curve.getTangent(t).normalize()),
    };
  }, [curve]);
  const mid = useMemo(() => curve.getPoint(0.5).toArray(), [curve]);

  useFrame(() => {
    const span = Math.max(1, lb - la);
    const local = (timeRef.current - la) / span;
    const vis = local >= 0 && local < 1;
    if (packet.current) {
      packet.current.visible = vis && !dimmed;
      if (vis) {
        const e = local * local * (3 - 2 * local);
        curve.getPoint(e, packet.current.position);
      }
    }
    if (label.current) label.current.style.opacity = (vis || hl) && !dimmed ? '1' : '0';
  });

  const c = hl ? (isLight ? '#0f172a' : '#ffffff') : color;
  return (
    <group>
      <Line
        points={points}
        color={c}
        lineWidth={hl ? 2.4 : 1.3}
        transparent
        opacity={dimmed ? 0.07 : hl ? 0.95 : 0.55}
      />
      <mesh position={arrow.pos} quaternion={arrow.quat}>
        <coneGeometry args={[0.13, 0.36, 12]} />
        <meshBasicMaterial color={c} transparent opacity={dimmed ? 0.1 : 0.95} />
      </mesh>
      <mesh ref={packet} visible={false}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshBasicMaterial color={isLight ? '#0f172a' : '#ffffff'} />
        <mesh>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.35} />
        </mesh>
      </mesh>
      {edge[2] && (
        <Html position={mid} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
          <div
            ref={label}
            style={{
              opacity: 0,
              transition: 'opacity .25s',
              padding: '1px 6px',
              borderRadius: 5,
              fontSize: 10,
              whiteSpace: 'nowrap',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              color: isLight ? '#0f172a' : '#0b1020',
              background: isLight ? 'rgba(255,255,255,.94)' : color,
              border: isLight ? `1px solid ${color}` : 'none',
            }}
          >
            {edge[2]}
          </div>
        </Html>
      )}
    </group>
  );
}

function Scene({
  nodes,
  layout,
  positions,
  setPos,
  timeRef,
  playing,
  speed,
  total,
  hl,
  selected,
  hovered,
  setHovered,
  setSelected,
  autoRotate,
  fitKey,
  isLight,
}) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);

  useFrame((_, dt) => {
    if (playing) timeRef.current = (timeRef.current + dt * speed * 0.5) % total;
  });

  useEffect(() => {
    const { w, h, d } = layout.extent;
    const radial = layout.mode === 'radial';
    const dir = (
      radial ? new THREE.Vector3(0.2, 0.85, 0.7) : new THREE.Vector3(0.28, 0.22, 1)
    ).normalize();
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const hh = radial ? Math.max(h, d * 0.8) : Math.max(h, d);
    const ww = radial ? Math.max(w, d) : w;
    const dist = Math.max(hh / tanV, ww / (tanV * aspect)) * 1.12 + (radial ? 0 : d) + 3;
    camera.position.copy(dir.multiplyScalar(dist));
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, layout, controls]);

  const startDrag = useCallback(
    (id, e) => {
      e.stopPropagation();
      const p = new THREE.Vector3(...positions[id]);
      const normal = camera.getWorldDirection(new THREE.Vector3());
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, p);
      const offset = new THREE.Vector3();
      const first = e.ray.intersectPlane(plane, new THREE.Vector3());
      if (first) offset.copy(p).sub(first);
      const wasRotating = controls ? controls.autoRotate : false;
      if (controls) {
        controls.enabled = false;
        controls.autoRotate = false;
      }
      const move = (ev) => {
        const rect = gl.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          -((ev.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
        if (hit) setPos(id, hit.add(offset).toArray());
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        document.body.style.cursor = '';
        if (controls) {
          controls.enabled = true;
          controls.autoRotate = wasRotating;
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    [positions, camera, gl, controls, raycaster, setPos]
  );

  const nodeById = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const floorY = useMemo(
    () => Math.min(...Object.values(positions).map((p) => p[1])) - 2.6,
    [positions]
  );
  const R = Math.max(layout.extent.w, layout.extent.h, layout.extent.d);
  const bgHex = isLight ? '#e2e8f0' : '#05070d';

  return (
    <>
      <color attach="background" args={[bgHex]} />
      <fog attach="fog" args={[bgHex, R * 2.2, R * 9]} />
      <ambientLight intensity={isLight ? 1.1 : 0.8} />
      <hemisphereLight args={isLight ? ['#ffffff', '#cbd5e1', 0.9] : ['#bcd0ff', '#1a1030', 0.9]} />
      <directionalLight position={[8, 12, 10]} intensity={isLight ? 1.6 : 2.2} />
      <directionalLight position={[-10, -4, -8]} intensity={0.8} color="#a78bfa" />
      {!isLight && <Stars radius={160} depth={60} count={2500} factor={5} fade speed={0.6} />}
      <gridHelper
        args={isLight ? [R * 5, 40, '#94a3b8', '#cbd5e1'] : [R * 5, 40, '#1f2a44', '#101828']}
        position={[0, floorY, 0]}
      />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.7}
      />

      {layout.edges.map((e) => {
        const from = nodeById[e[0]];
        const lit = !!hl && hl.has(e[0]) && hl.has(e[1]);
        return (
          <GraphEdge
            key={`${e[0]}>${e[1]}`}
            edge={e}
            a={positions[e[0]]}
            b={positions[e[1]]}
            la={layout.layer[e[0]]}
            lb={layout.layer[e[1]]}
            color={nodeColor(from)}
            timeRef={timeRef}
            hl={lit}
            dimmed={!!hl && !lit}
            isLight={isLight}
          />
        );
      })}

      {nodes.map((n) => (
        <GraphNode
          key={n.id}
          node={n}
          pos={positions[n.id]}
          layer={layout.layer[n.id]}
          timeRef={timeRef}
          hl={!!hl && hl.has(n.id)}
          dimmed={!!hl && !hl.has(n.id)}
          selected={selected === n.id}
          hovered={hovered === n.id}
          isLight={isLight}
          onOver={() => setHovered(n.id)}
          onOut={() => setHovered(null)}
          onClick={() => setSelected(n.id)}
          onDown={(e) => startDrag(n.id, e)}
        />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  HUD                                                                */
/* ------------------------------------------------------------------ */

const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const getGlass = (isLight) => ({
  background: isLight ? 'rgba(255,255,255,.88)' : 'rgba(8,12,22,.78)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: isLight ? '1px solid rgba(15,23,42,.12)' : '1px solid rgba(255,255,255,.09)',
  borderRadius: 14,
  color: isLight ? '#0f172a' : '#e2e8f0',
});

const getBtn = (on, isLight) => ({
  cursor: 'pointer',
  font: `600 12px ${mono}`,
  padding: '7px 11px',
  borderRadius: 9,
  color: on ? (isLight ? '#ffffff' : '#04121a') : isLight ? '#334155' : '#cbd5e1',
  background: on
    ? isLight
      ? '#0891b2'
      : '#22d3ee'
    : isLight
      ? 'rgba(15,23,42,.05)'
      : 'rgba(255,255,255,.06)',
  border: `1px solid ${
    on
      ? isLight
        ? '#0891b2'
        : '#22d3ee'
      : isLight
        ? 'rgba(15,23,42,.15)'
        : 'rgba(255,255,255,.12)'
  }`,
  whiteSpace: 'nowrap',
});

function Timeline({ timeRef, total, layout, nodes, onScrub, isLight }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setV(timeRef.current), 90);
    return () => clearInterval(id);
  }, [timeRef]);
  const stage = Math.min(layout.K, Math.floor(v));
  const names = (layout.groups[stage] || [])
    .map((id) => nodes.find((n) => n.id === id)?.label)
    .filter(Boolean)
    .join(' · ');
  return (
    <div style={{ flex: '1 1 220px', minWidth: 180 }}>
      <input
        type="range"
        min={0}
        max={total}
        step={0.01}
        value={v}
        onChange={(e) => {
          const x = parseFloat(e.target.value);
          timeRef.current = x;
          setV(x);
          onScrub?.();
        }}
        style={{ width: '100%', accentColor: isLight ? '#0891b2' : '#22d3ee' }}
        aria-label="Timeline"
      />
      <div
        style={{
          font: `11px ${mono}`,
          color: isLight ? '#475569' : '#94a3b8',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        stage {stage + 1}/{layout.K + 1} — {names}
      </div>
    </div>
  );
}

function Chip({ children, onClick, color = '#94a3b8', isLight }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        cursor: 'pointer',
        font: `11px ${mono}`,
        color: isLight ? '#0f172a' : '#e2e8f0',
        background: isLight ? 'rgba(15,23,42,.04)' : 'rgba(255,255,255,.05)',
        border: `1px solid ${color}${isLight ? 'aa' : '66'}`,
        borderRadius: 999,
        padding: '3px 9px',
      }}
    >
      {children}
    </button>
  );
}

function Section({ title, children, isLight }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          font: `700 10px ${mono}`,
          letterSpacing: '.14em',
          textTransform: 'uppercase',
          color: isLight ? '#475569' : '#64748b',
          marginBottom: 7,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Public component                                                   */
/* ------------------------------------------------------------------ */

export default function DagViewer({
  meta = {},
  graph,
  defaultLayout = 'layered',
  onNodeAction,
  showPanel = true,
  theme = 'dark',
  style,
  className,
}) {
  const isLight = theme === 'light';
  const glass = getGlass(isLight);
  const btn = (on) => getBtn(on, isLight);

  const { nodes, edges } = graph;
  const [mode, setMode] = useState(defaultLayout);
  const layout = useMemo(() => computeLayout(nodes, edges, mode), [nodes, edges, mode]);
  const [override, setOverride] = useState({});
  useEffect(() => setOverride({}), [layout]);
  const positions = useMemo(() => ({ ...layout.positions, ...override }), [layout, override]);
  const setPos = useCallback((id, p) => setOverride((o) => ({ ...o, [id]: p })), []);

  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [exIdx, setExIdx] = useState(-1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [panelOpen, setPanelOpen] = useState(
    showPanel && (typeof window === 'undefined' || window.innerWidth > 900)
  );
  const [fitKey, setFitKey] = useState(0);
  const [copied, setCopied] = useState(-1);
  const timeRef = useRef(0);
  const total = layout.K + 1.6;

  const examples = meta.examples || [];
  const focus = exIdx >= 0 && examples[exIdx] ? examples[exIdx].focus : null;

  const hl = useMemo(() => {
    if (hovered) return related(layout, hovered);
    if (focus) return new Set(focus);
    if (selected) return related(layout, selected);
    return null;
  }, [hovered, focus, selected, layout]);

  const sel = selected ? nodes.find((n) => n.id === selected) : null;
  const byId = (id) => nodes.find((n) => n.id === id);

  const copy = (text, i) => {
    navigator.clipboard?.writeText(text);
    setCopied(i);
    setTimeout(() => setCopied(-1), 1200);
  };

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 460,
        overflow: 'hidden',
        background: isLight ? '#e2e8f0' : '#05070d',
        borderRadius: 16,
        ...style,
      }}
    >
      <Canvas
        camera={{ position: [10, 8, 18], fov: 50, near: 0.1, far: 1200 }}
        dpr={[1, 2]}
        onPointerMissed={() => {
          setSelected(null);
          setExIdx(-1);
        }}
      >
        <Scene
          nodes={nodes}
          layout={layout}
          positions={positions}
          setPos={setPos}
          timeRef={timeRef}
          playing={playing}
          speed={speed}
          total={total}
          hl={hl}
          selected={selected}
          hovered={hovered}
          setHovered={setHovered}
          setSelected={setSelected}
          autoRotate={autoRotate}
          fitKey={fitKey}
          isLight={isLight}
        />
      </Canvas>

      {/* title */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          maxWidth: panelOpen ? '34%' : '70%',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            font: `800 26px ${mono}`,
            color: isLight ? '#0f172a' : '#f8fafc',
            letterSpacing: '-.02em',
          }}
        >
          {meta.name}
        </div>
        {meta.title && (
          <div
            style={{
              font: '600 13px system-ui',
              color: isLight ? '#0891b2' : '#22d3ee',
              marginTop: 2,
            }}
          >
            {meta.title}
          </div>
        )}
        {meta.summary && (
          <div
            style={{
              font: '12px/1.5 system-ui',
              color: isLight ? '#475569' : '#94a3b8',
              marginTop: 6,
            }}
          >
            {meta.summary}
          </div>
        )}
      </div>

      {/* legend */}
      <div
        style={{
          position: 'absolute',
          left: 16,
          bottom: 84,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px 12px',
          maxWidth: panelOpen ? '55%' : '90%',
          pointerEvents: 'none',
        }}
      >
        {Object.entries(KINDS)
          .filter(
            ([k]) =>
              nodes.some((n) => nodeKind(n) === k) && !(k === 'hub' && nodes.every((n) => n.color))
          )
          .map(([k, v]) => (
            <span
              key={k}
              style={{
                font: `11px ${mono}`,
                color: isLight ? '#475569' : '#94a3b8',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <i
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 3,
                  background: v.color,
                  display: 'inline-block',
                }}
              />
              {v.label}
            </span>
          ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 16,
          bottom: 66,
          font: `10px ${mono}`,
          color: isLight ? '#64748b' : '#475569',
          pointerEvents: 'none',
        }}
      >
        drag orbit · scroll zoom · right-drag pan · drag a node to move it · hover traces the path ·
        click inspects
      </div>

      {/* bottom control bar */}
      <div
        style={{
          ...glass,
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 12,
          padding: '8px 12px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button type="button" style={btn(playing)} onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <Timeline
          timeRef={timeRef}
          total={total}
          layout={layout}
          nodes={nodes}
          onScrub={() => setPlaying(false)}
          isLight={isLight}
        />
        <select
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          style={{
            ...btn(false),
            appearance: 'auto',
            background: isLight ? '#ffffff' : '#0b1220',
          }}
          aria-label="Speed"
        >
          {[0.25, 0.5, 1, 2, 4].map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <button
          type="button"
          style={btn(false)}
          onClick={() => setMode((m) => (m === 'layered' ? 'radial' : 'layered'))}
        >
          ◫ {mode === 'layered' ? 'Layered' : 'Radial'}
        </button>
        <button type="button" style={btn(autoRotate)} onClick={() => setAutoRotate((r) => !r)}>
          ⟳ Spin
        </button>
        <button
          type="button"
          style={btn(false)}
          onClick={() => {
            setOverride({});
            setFitKey((k) => k + 1);
          }}
        >
          ⌖ Reset
        </button>
        {showPanel && (
          <button type="button" style={btn(panelOpen)} onClick={() => setPanelOpen((o) => !o)}>
            ☰ Panel
          </button>
        )}
      </div>

      {/* side panel */}
      {showPanel && panelOpen && (
        <div
          style={{
            ...glass,
            position: 'absolute',
            top: 12,
            right: 12,
            bottom: 84,
            width: 'min(340px, calc(100% - 24px))',
            padding: 16,
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        >
          <Section title="Inspector" isLight={isLight}>
            {sel ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i
                    style={{ width: 12, height: 12, borderRadius: 4, background: nodeColor(sel) }}
                  />
                  <span
                    style={{ font: `700 15px ${mono}`, color: isLight ? '#0f172a' : '#f8fafc' }}
                  >
                    {sel.label}
                  </span>
                </div>
                <div
                  style={{
                    font: `11px ${mono}`,
                    color: isLight ? '#475569' : '#64748b',
                    margin: '3px 0 8px',
                  }}
                >
                  {KINDS[nodeKind(sel)].label} · stage {layout.layer[sel.id] + 1}
                </div>
                {sel.desc && (
                  <p
                    style={{
                      font: '13px/1.55 system-ui',
                      color: isLight ? '#334155' : '#cbd5e1',
                      margin: '0 0 10px',
                    }}
                  >
                    {sel.desc}
                  </p>
                )}
                {layout.parents[sel.id].length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div
                      style={{
                        font: `10px ${mono}`,
                        color: isLight ? '#475569' : '#64748b',
                        marginBottom: 4,
                      }}
                    >
                      ◂ RECEIVES FROM
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {layout.parents[sel.id].map((id) => (
                        <Chip
                          key={id}
                          color={nodeColor(byId(id))}
                          onClick={() => setSelected(id)}
                          isLight={isLight}
                        >
                          {byId(id).label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                )}
                {layout.children[sel.id].length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div
                      style={{
                        font: `10px ${mono}`,
                        color: isLight ? '#475569' : '#64748b',
                        marginBottom: 4,
                      }}
                    >
                      SENDS TO ▸
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {layout.children[sel.id].map((id) => (
                        <Chip
                          key={id}
                          color={nodeColor(byId(id))}
                          onClick={() => setSelected(id)}
                          isLight={isLight}
                        >
                          {byId(id).label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                )}
                {sel.action && onNodeAction && (
                  <button
                    type="button"
                    style={{
                      ...btn(true),
                      width: '100%',
                      marginTop: 6,
                      padding: '10px 12px',
                      fontSize: 13,
                    }}
                    onClick={() => onNodeAction(sel.action)}
                  >
                    Open {sel.label} visualization →
                  </button>
                )}
              </div>
            ) : (
              <p
                style={{
                  font: '13px/1.55 system-ui',
                  color: isLight ? '#475569' : '#64748b',
                  margin: 0,
                }}
              >
                Click any node to inspect it. Hover to trace everything upstream and downstream of
                it.
              </p>
            )}
          </Section>

          {examples.length > 0 && (
            <Section title="Try it — click to trace" isLight={isLight}>
              <div style={{ display: 'grid', gap: 8 }}>
                {examples.map((ex, i) => {
                  const on = exIdx === i;
                  return (
                    <div
                      key={ex.cmd}
                      onClick={() => {
                        setExIdx(on ? -1 : i);
                        setSelected(null);
                      }}
                      style={{
                        cursor: 'pointer',
                        padding: 10,
                        borderRadius: 10,
                        background: on
                          ? isLight
                            ? 'rgba(8,145,178,.1)'
                            : 'rgba(34,211,238,.1)'
                          : isLight
                            ? 'rgba(15,23,42,.03)'
                            : 'rgba(255,255,255,.04)',
                        border: `1px solid ${
                          on
                            ? isLight
                              ? '#0891b2'
                              : '#22d3ee'
                            : isLight
                              ? 'rgba(15,23,42,.1)'
                              : 'rgba(255,255,255,.08)'
                        }`,
                      }}
                    >
                      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                        <code
                          style={{
                            flex: 1,
                            font: `12px/1.5 ${mono}`,
                            color: isLight ? '#047857' : '#a7f3d0',
                            wordBreak: 'break-all',
                          }}
                        >
                          <span style={{ color: isLight ? '#64748b' : '#475569' }}>$ </span>
                          {ex.cmd}
                        </code>
                        <button
                          type="button"
                          style={{ ...btn(false), padding: '2px 7px', fontSize: 10 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            copy(ex.cmd, i);
                          }}
                        >
                          {copied === i ? 'copied' : 'copy'}
                        </button>
                      </div>
                      <div
                        style={{
                          font: '12px/1.45 system-ui',
                          color: isLight ? '#475569' : '#94a3b8',
                          marginTop: 5,
                        }}
                      >
                        {ex.desc}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          <Section title="Nodes" isLight={isLight}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {nodes.map((n) => (
                <Chip
                  key={n.id}
                  color={nodeColor(n)}
                  onClick={() => setSelected(n.id)}
                  isLight={isLight}
                >
                  {n.label}
                </Chip>
              ))}
            </div>
          </Section>
        </div>
      )}
    </div>
  );
}
