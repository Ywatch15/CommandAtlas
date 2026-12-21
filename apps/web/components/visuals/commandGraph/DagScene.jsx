/* eslint-disable react/no-unknown-property */
'use client';

// <DagScene /> — 3D Linux Command Graph canvas.
import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { buildGraph } from '@/lib/commandGraph/layout.js';
import { categories as defaultCategories } from '@/lib/commandGraph/categories.js';

const UP = new THREE.Vector3(0, 1, 0);

/* ───────────── Edge: curved line + arrow head + flowing particle ───────────── */
function Edge({ from, to, colorA, colorB, state, index, isLight }) {
  const particle = useRef();

  const { curve, points, colors, arrowPos, arrowQuat } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().lerp(b, 0.5);
    const out = new THREE.Vector3(0, mid.y, mid.z);
    if (out.length() < 0.01) out.set(0, 1, 0);
    out.normalize().multiplyScalar(0.6 + a.distanceTo(b) * 0.07);
    mid.add(out);

    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    const pts = c.getPoints(40);
    const ca = new THREE.Color(colorA);
    const cb = new THREE.Color(colorB);
    const cols = pts.map((_, i) => {
      const col = ca.clone().lerp(cb, i / (pts.length - 1));
      return [col.r, col.g, col.b];
    });
    const aPos = c.getPoint(0.86);
    const aQuat = new THREE.Quaternion().setFromUnitVectors(UP, c.getTangent(0.86).normalize());
    return { curve: c, points: pts, colors: cols, arrowPos: aPos, arrowQuat: aQuat };
  }, [from, to, colorA, colorB]);

  const speed = 0.12 + (index % 5) * 0.015;
  const offset = (index * 0.37) % 1;

  useFrame(({ clock }) => {
    if (!particle.current) return;
    const t = 0.1 + ((clock.elapsedTime * speed + offset) % 1) * 0.76;
    particle.current.position.copy(curve.getPoint(t));
  });

  const opacity = state === 'active' ? 1 : state === 'dim' ? 0.08 : 0.45;
  const width = state === 'active' ? 2.6 : 1.2;

  return (
    <group>
      <Line points={points} vertexColors={colors} lineWidth={width} transparent opacity={opacity} />
      <mesh position={arrowPos} quaternion={arrowQuat}>
        <coneGeometry args={[0.11, 0.3, 12]} />
        <meshBasicMaterial color={colorB} transparent opacity={opacity} />
      </mesh>
      <mesh ref={particle} visible={state !== 'dim'}>
        <sphereGeometry args={[state === 'active' ? 0.075 : 0.045, 10, 10]} />
        <meshBasicMaterial
          color={isLight ? '#0f172a' : '#ffffff'}
          transparent
          opacity={state === 'active' ? 1 : 0.6}
        />
      </mesh>
    </group>
  );
}

/* ───────────── Node: glowing sphere + label ───────────── */
function Node({ node, color, state, selected, hovered, onHover, onSelect, isLight }) {
  const body = useRef();
  const halo = useRef();
  const ring = useRef();
  const radius = 0.42 + Math.min(node.degree, 6) * 0.04;

  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-dt * 9);
    const targetScale = selected ? 1.4 : hovered ? 1.25 : 1;
    const pulse = selected ? 1 + Math.sin(clock.elapsedTime * 3) * 0.05 : 1;
    if (body.current) {
      body.current.scale.setScalar(
        THREE.MathUtils.lerp(body.current.scale.x, targetScale * pulse, k)
      );
      const targetEmissive =
        state === 'dim' ? 0.05 : selected || hovered ? 1.3 : state === 'active' ? 0.9 : 0.55;
      body.current.material.emissiveIntensity = THREE.MathUtils.lerp(
        body.current.material.emissiveIntensity,
        targetEmissive,
        k
      );
      const targetOpacity = state === 'dim' ? 0.22 : 1;
      body.current.material.opacity = THREE.MathUtils.lerp(
        body.current.material.opacity,
        targetOpacity,
        k
      );
    }
    if (halo.current) {
      halo.current.scale.setScalar(THREE.MathUtils.lerp(halo.current.scale.x, targetScale, k));
      halo.current.material.opacity = THREE.MathUtils.lerp(
        halo.current.material.opacity,
        state === 'dim' ? 0.0 : selected || hovered ? 0.28 : 0.13,
        k
      );
    }
    if (ring.current) {
      ring.current.rotation.x += dt * 0.9;
      ring.current.rotation.y += dt * 0.6;
    }
  });

  return (
    <group position={node.position}>
      <mesh
        ref={body}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover(node.id);
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          onHover(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id);
        }}
      >
        <sphereGeometry args={[radius, 40, 40]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.55}
          roughness={0.35}
          metalness={0.25}
          transparent
        />
      </mesh>

      <mesh ref={halo} raycast={() => null}>
        <sphereGeometry args={[radius * 1.7, 24, 24]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.13}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {selected && (
        <mesh ref={ring} raycast={() => null}>
          <torusGeometry args={[radius * 1.9, 0.02, 12, 80]} />
          <meshBasicMaterial color={isLight ? '#0f172a' : '#ffffff'} transparent opacity={0.8} />
        </mesh>
      )}

      <Html
        center
        position={[0, -(radius + 0.5), 0]}
        distanceFactor={9}
        zIndexRange={[20, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: 0.3,
            color:
              selected || hovered
                ? isLight
                  ? '#020617'
                  : '#ffffff'
                : isLight
                  ? '#0f172a'
                  : '#dbe4f3',
            opacity: state === 'dim' ? 0.25 : 1,
            textShadow: isLight
              ? '0 0 6px rgba(255,255,255,.95), 0 1px 2px rgba(255,255,255,.9)'
              : '0 0 8px rgba(0,0,0,.95), 0 1px 2px rgba(0,0,0,.9)',
            whiteSpace: 'nowrap',
            transition: 'opacity .25s',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        >
          {node.label}
        </div>
      </Html>
    </group>
  );
}

/* ───────────── Layer rings (visual guide for each DAG stage) ───────────── */
function LayerGuide({ layer, total, isLight }) {
  const pts = useMemo(() => {
    if (!layer.radius) return null;
    return Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return [layer.x, Math.sin(a) * layer.radius, Math.cos(a) * layer.radius];
    });
  }, [layer]);
  const labelY = (layer.radius || 0) + 1.2;
  return (
    <group>
      {pts && (
        <Line
          points={pts}
          color={isLight ? '#94a3b8' : '#3b4a6b'}
          lineWidth={1}
          transparent
          opacity={isLight ? 0.5 : 0.35}
          dashed
          dashSize={0.3}
          gapSize={0.25}
        />
      )}
      <Html
        center
        position={[layer.x, labelY, 0]}
        distanceFactor={12}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[10, 0]}
      >
        <div
          style={{
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12,
            letterSpacing: 3,
            color: isLight ? '#475569' : '#5d6f94',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        >
          {layer.depth === 0
            ? 'ROOTS'
            : layer.depth === total - 1
              ? `STAGE ${layer.depth} · LEAF`
              : `STAGE ${layer.depth}`}
        </div>
      </Html>
    </group>
  );
}

/* ───────────── Camera rig: smoothly re-centres on the selection ───────────── */
function Rig({ target, autoRotate }) {
  const controls = useRef();
  const camera = useThree((s) => s.camera);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const prev = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    goal.set(...target);
    prev.copy(c.target);
    c.target.lerp(goal, 1 - Math.exp(-dt * 4));
    camera.position.add(prev.subVectors(c.target, prev));
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={48}
      autoRotate={autoRotate}
      autoRotateSpeed={0.5}
    />
  );
}

/* ───────────── Public component ───────────── */
export default function DagScene({
  nodes,
  categories = defaultCategories,
  selectedId: controlledId,
  onSelect,
  activeCategories = null,
  autoRotate = true,
  isLight = false,
}) {
  const graph = useMemo(() => buildGraph(nodes), [nodes]);
  const [innerId, setInnerId] = useState(null);
  const [hoverId, setHoverId] = useState(null);

  const selectedId = controlledId !== undefined ? controlledId : innerId;
  const select = (id) => {
    setInnerId(id);
    onSelect?.(id);
  };

  const nodeMap = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const colorOf = (n) => categories[n.category]?.color || '#94a3b8';

  const focusId = hoverId || selectedId;
  const up = focusId ? graph.up[focusId] : null;
  const down = focusId ? graph.down[focusId] : null;

  const nodeState = (n) => {
    if (focusId) {
      if (n.id === focusId || up.has(n.id) || down.has(n.id)) return 'active';
      return 'dim';
    }
    if (activeCategories && !activeCategories.has(n.category)) return 'dim';
    return 'normal';
  };

  const edgeState = (e) => {
    if (focusId) {
      const inUp = (id) => id === focusId || up.has(id);
      const inDown = (id) => id === focusId || down.has(id);
      return (inUp(e.from) && inUp(e.to)) || (inDown(e.from) && inDown(e.to)) ? 'active' : 'dim';
    }
    if (activeCategories) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      return activeCategories.has(a.category) && activeCategories.has(b.category)
        ? 'normal'
        : 'dim';
    }
    return 'normal';
  };

  const target =
    selectedId && nodeMap.get(selectedId) ? nodeMap.get(selectedId).position : [0, 0, 0];
  const bg = isLight ? '#e2e8f0' : '#060913';

  return (
    <Canvas
      camera={{ position: [5, 9, 27], fov: 50 }}
      dpr={[1, 2]}
      onPointerMissed={() => select(null)}
      style={{ width: '100%', height: '100%', background: bg }}
    >
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 35, 85]} />
      <ambientLight intensity={isLight ? 1.1 : 0.9} />
      <directionalLight position={[10, 14, 10]} intensity={isLight ? 1.3 : 1.8} />
      <directionalLight position={[-12, -6, -8]} intensity={0.6} color="#6d8cff" />
      {!isLight && (
        <Stars radius={90} depth={50} count={2500} factor={3.2} saturation={0} fade speed={0.6} />
      )}

      {graph.layers.map((l) => (
        <LayerGuide key={l.depth} layer={l} total={graph.layers.length} isLight={isLight} />
      ))}

      {graph.edges.map((e, i) => {
        const a = nodeMap.get(e.from);
        const b = nodeMap.get(e.to);
        return (
          <Edge
            key={e.id}
            index={i}
            from={a.position}
            to={b.position}
            colorA={colorOf(a)}
            colorB={colorOf(b)}
            state={edgeState(e)}
            isLight={isLight}
          />
        );
      })}

      {graph.nodes.map((n) => (
        <Node
          key={n.id}
          node={n}
          color={colorOf(n)}
          state={nodeState(n)}
          selected={n.id === selectedId}
          hovered={n.id === hoverId}
          onHover={setHoverId}
          onSelect={select}
          isLight={isLight}
        />
      ))}

      <Rig target={target} autoRotate={autoRotate && !focusId} />
    </Canvas>
  );
}
