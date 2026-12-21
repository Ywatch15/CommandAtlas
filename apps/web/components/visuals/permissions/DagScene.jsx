/* eslint-disable react/no-unknown-property */
'use client';

// DagScene.jsx – the 3D canvas for the Permissions & Ownership Command Graph
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Stars, Line } from '@react-three/drei';
import * as THREE from 'three';

const NODE_R = 0.62;

function Shape({ category }) {
  switch (category) {
    case 'ownership':
      return <octahedronGeometry args={[NODE_R * 1.2, 0]} />;
    case 'permissions':
      return <icosahedronGeometry args={[NODE_R, 1]} />;
    case 'special':
      return <dodecahedronGeometry args={[NODE_R * 1.1, 0]} />;
    case 'attributes':
      return <boxGeometry args={[NODE_R * 1.3, NODE_R * 1.3, NODE_R * 1.3]} />;
    case 'acl':
      return <icosahedronGeometry args={[NODE_R * 1.1, 0]} />;
    case 'serialization':
      return <tetrahedronGeometry args={[NODE_R * 1.3, 0]} />;
    case 'privilege':
      return <torusKnotGeometry args={[NODE_R * 0.7, 0.2, 64, 8]} />;
    default:
      return <sphereGeometry args={[NODE_R, 24, 24]} />;
  }
}

function GraphNode({ cmd, color, position, state, onSelect, onHover, isLight }) {
  const mesh = useRef();
  const halo = useRef();
  const [hovered, setHovered] = useState(false);
  const dim = state === 'dim';
  const selected = state === 'selected';

  useFrame((s, dt) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += dt * (selected ? 1.2 : 0.45);
    mesh.current.rotation.x += dt * 0.18;
    const target = selected ? 1.5 : hovered ? 1.25 : 1;
    const k = THREE.MathUtils.damp(mesh.current.scale.x, target, 7, dt);
    mesh.current.scale.setScalar(k);
    if (halo.current) {
      halo.current.scale.setScalar(k * (1.9 + Math.sin(s.clock.elapsedTime * 2.2) * 0.12));
      halo.current.rotation.z += dt * 0.6;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  const emissive = selected ? 1.4 : state === 'active' ? 0.8 : dim ? 0.1 : 0.55;

  return (
    <group position={position}>
      <mesh
        ref={mesh}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(cmd.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover(cmd.id);
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
        }}
      >
        <Shape category={cmd.category} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isLight ? emissive * 0.65 : emissive}
          roughness={0.25}
          metalness={0.55}
          flatShading
          transparent
          opacity={dim ? 0.18 : 1}
        />
      </mesh>

      {!dim && (
        <mesh ref={halo}>
          <ringGeometry args={[NODE_R * 0.78, NODE_R * 0.86, 48]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={selected ? 0.9 : 0.25}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <Html
        position={[0, -NODE_R * 2.1, 0]}
        center
        zIndexRange={[20, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          style={{
            whiteSpace: 'nowrap',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: selected ? 14 : 12,
            fontWeight: selected ? 700 : 500,
            color: selected ? (isLight ? '#0f172a' : '#fff') : isLight ? '#0f172a' : color,
            opacity: dim ? 0.22 : 1,
            padding: '2px 8px',
            borderRadius: 999,
            background: selected
              ? `${color}${isLight ? '44' : '55'}`
              : isLight
                ? 'rgba(255,255,255,0.9)'
                : 'rgba(5,8,22,0.65)',
            border: `1px solid ${color}${selected ? 'ff' : isLight ? 'aa' : '44'}`,
            backdropFilter: 'blur(4px)',
            transition: 'all .2s',
          }}
        >
          {cmd.name}
        </div>
      </Html>
    </group>
  );
}

function GraphEdge({ edge, a, b, colorA, colorB, state, flow, showLabel, isLight }) {
  const { curve, points, end, tangent, mid } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const dir = B.clone().sub(A);
    const len = dir.length();
    dir.normalize();
    const start = A.clone().addScaledVector(dir, NODE_R * 1.5);
    const finish = B.clone().addScaledVector(dir, -NODE_R * 1.7);
    const m = start.clone().add(finish).multiplyScalar(0.5);
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0.35)).normalize();
    m.addScaledVector(side, len * 0.12);
    const c = new THREE.QuadraticBezierCurve3(start, m, finish);
    return {
      curve: c,
      points: c.getPoints(36),
      end: finish,
      tangent: c.getTangent(1).normalize(),
      mid: c.getPoint(0.5),
    };
  }, [a, b]);

  const quat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent),
    [tangent]
  );

  const p1 = useRef();
  const p2 = useRef();
  const active = state === 'active';
  const dim = state === 'dim';
  const colors = useMemo(() => {
    const ca = new THREE.Color(colorA);
    return ca.lerp(new THREE.Color(colorB), 0.5);
  }, [colorA, colorB]);

  const seed = useMemo(() => ((edge.from.length * 7 + edge.to.length * 3) % 10) / 10, [edge]);

  useFrame((s) => {
    if (!flow || dim) return;
    const speed = active ? 0.35 : 0.16;
    [p1, p2].forEach((r, i) => {
      if (!r.current) return;
      const t = (s.clock.elapsedTime * speed + seed + i * 0.5) % 1;
      r.current.position.copy(curve.getPoint(t));
    });
  });

  const arrowPos = end.clone().addScaledVector(tangent, -0.28);
  const particleColor = isLight ? '#0f172a' : '#ffffff';

  return (
    <group>
      <Line
        points={points}
        color={colors}
        lineWidth={active ? 2.4 : 1.1}
        transparent
        opacity={dim ? 0.05 : active ? 0.95 : isLight ? 0.55 : 0.4}
        depthWrite={false}
      />
      <mesh position={arrowPos} quaternion={quat}>
        <coneGeometry args={[0.17, 0.55, 12]} />
        <meshBasicMaterial color={colors} transparent opacity={dim ? 0.06 : active ? 1 : 0.65} />
      </mesh>
      {flow && !dim && (
        <>
          <mesh ref={p1}>
            <sphereGeometry args={[active ? 0.1 : 0.06, 8, 8]} />
            <meshBasicMaterial color={particleColor} transparent opacity={active ? 1 : 0.6} />
          </mesh>
          <mesh ref={p2}>
            <sphereGeometry args={[active ? 0.1 : 0.06, 8, 8]} />
            <meshBasicMaterial color={particleColor} transparent opacity={active ? 1 : 0.6} />
          </mesh>
        </>
      )}
      {showLabel && (
        <Html position={mid} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              whiteSpace: 'nowrap',
              fontFamily: 'ui-sans-serif, system-ui, sans-serif',
              fontSize: 11,
              color: isLight ? '#0f172a' : '#e2e8f0',
              padding: '1px 7px',
              borderRadius: 6,
              background: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(2,6,23,0.85)',
              border: isLight ? '1px solid rgba(15,23,42,0.2)' : '1px solid rgba(148,163,184,0.35)',
            }}
          >
            {edge.label}
          </div>
        </Html>
      )}
    </group>
  );
}

function CameraRig({ target, resetKey, home }) {
  const controls = useThree((s) => s.controls);
  const camera = useThree((s) => s.camera);
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.position.set(...home);
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    if (!controls) return;
    v.set(...target);
    controls.target.lerp(v, 1 - Math.exp(-4 * dt));
  });
  return null;
}

export default function DagScene({
  nodes,
  edges,
  layout,
  colors,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  hiddenCats,
  matches,
  up,
  down,
  autoRotate = true,
  flow = true,
  resetKey = 0,
  theme = 'dark',
}) {
  const isLight = theme === 'light';
  const focusId = hoveredId || selectedId;
  const narrow = typeof window !== 'undefined' && window.innerWidth < 768;
  const home = narrow ? [0, 10, 58] : [-6, 9, 38];

  const nodeState = (id) => {
    const cmd = nodes.find((n) => n.id === id);
    if (hiddenCats.has(cmd.category)) return 'hidden';
    if (matches && !matches.has(id)) return 'dim';
    if (!focusId) return 'idle';
    if (id === focusId) return 'selected';
    if (up.has(id) || down.has(id)) return 'active';
    return 'dim';
  };

  const edgeState = (e) => {
    const fc = nodes.find((n) => n.id === e.from).category;
    const tc = nodes.find((n) => n.id === e.to).category;
    if (hiddenCats.has(fc) || hiddenCats.has(tc)) return 'hidden';
    if (matches && !(matches.has(e.from) && matches.has(e.to))) return 'dim';
    if (!focusId) return 'idle';
    const upSet = new Set([...up, focusId]);
    const downSet = new Set([...down, focusId]);
    if ((upSet.has(e.from) && upSet.has(e.to)) || (downSet.has(e.from) && downSet.has(e.to))) {
      return 'active';
    }
    return 'dim';
  };

  const target = selectedId ? layout.positions[selectedId] : [0, 0, 0];
  const bgHex = isLight ? '#e2e8f0' : '#050816';

  return (
    <Canvas
      camera={{ position: home, fov: 50, near: 0.1, far: 400 }}
      dpr={[1, 2]}
      onPointerMissed={() => onSelect(null)}
      gl={{ antialias: true }}
    >
      <color attach="background" args={[bgHex]} />
      <fog attach="fog" args={[bgHex, 45, 120]} />
      <ambientLight intensity={isLight ? 0.95 : 0.55} />
      <pointLight position={[0, 14, 14]} intensity={isLight ? 450 : 900} color="#9fb4ff" />
      <pointLight position={[-20, -8, -10]} intensity={isLight ? 260 : 500} color="#f472b6" />
      <pointLight position={[20, -6, 10]} intensity={isLight ? 260 : 500} color="#22d3ee" />
      {!isLight && (
        <Stars radius={90} depth={50} count={2500} factor={3.5} saturation={0} fade speed={0.6} />
      )}

      {Array.from({ length: layout.maxLayer + 1 }, (_, l) => {
        const x = (l - layout.maxLayer / 2) * 5.2;
        return (
          <group key={l} position={[x, 0, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <ringGeometry args={[7.4, 7.46, 64]} />
              <meshBasicMaterial
                color={isLight ? '#94a3b8' : '#334155'}
                transparent
                opacity={isLight ? 0.5 : 0.45}
                side={THREE.DoubleSide}
              />
            </mesh>
            <Html position={[0, -8.6, 0]} center style={{ pointerEvents: 'none' }}>
              <div
                style={{
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 10,
                  letterSpacing: 2,
                  color: isLight ? '#475569' : '#64748b',
                }}
              >
                DEPTH {l}
              </div>
            </Html>
          </group>
        );
      })}

      {edges.map((e) => {
        const st = edgeState(e);
        if (st === 'hidden') return null;
        const fromCmd = nodes.find((n) => n.id === e.from);
        const toCmd = nodes.find((n) => n.id === e.to);
        return (
          <GraphEdge
            key={`${e.from}-${e.to}`}
            edge={e}
            a={layout.positions[e.from]}
            b={layout.positions[e.to]}
            colorA={colors[fromCmd.category]}
            colorB={colors[toCmd.category]}
            state={st}
            flow={flow}
            showLabel={!!focusId && (e.from === focusId || e.to === focusId) && st === 'active'}
            isLight={isLight}
          />
        );
      })}

      {nodes.map((n) => {
        const st = nodeState(n.id);
        if (st === 'hidden') return null;
        return (
          <GraphNode
            key={n.id}
            cmd={n}
            color={colors[n.category]}
            position={layout.positions[n.id]}
            state={st}
            onSelect={onSelect}
            onHover={onHover}
            isLight={isLight}
          />
        );
      })}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        autoRotate={autoRotate && !selectedId}
        autoRotateSpeed={0.5}
        minDistance={6}
        maxDistance={90}
      />
      <CameraRig target={target} resetKey={resetKey} home={home} />
    </Canvas>
  );
}
