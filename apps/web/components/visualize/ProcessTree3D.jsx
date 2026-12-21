'use client';

import React, { useEffect, useRef } from 'react';
import { getProcessSceneGraph } from '@/lib/visualize/engines/processTree.js';

const STATE_HEX = {
  R: 0xa3e635,
  S: 0x38bdf8,
  T: 0xfacc15,
  Z: 0xef4444,
  X: 0x3f3f46,
};

/**
 * Lazy-loaded Three.js renderer for `process-tree`.
 * Uses InstancedMesh for process nodes, shared geometries/materials,
 * DPR capped at 2, on-demand rendering, visibility/intersection pause,
 * and full GPU disposal on unmount.
 */
export default function ProcessTree3D({ state, highlight = [], reducedMotion = false }) {
  const hostRef = useRef(null);
  const renderRef = useRef(null);
  const stateRef = useRef({ state, highlight, reducedMotion });
  stateRef.current = { state, highlight, reducedMotion };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let disposed = false;
    let cleanup = () => {};

    import('three').then((THREE) => {
      if (disposed || !host) return;

      const width = host.clientWidth || 560;
      const height = host.clientHeight || 310;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
      camera.position.set(0, 0.5, 7.6);
      camera.lookAt(0, 0, 0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.75);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(4, 6, 8);
      scene.add(ambient, dir);

      const MAX_PROCS = 64;
      const nodeGeo = new THREE.BoxGeometry(0.9, 0.55, 0.55);
      const nodeMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.15 });
      const instanced = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_PROCS);
      scene.add(instanced);

      const edgeGroup = new THREE.Group();
      scene.add(edgeGroup);

      const normalEdgeMat = new THREE.LineBasicMaterial({
        color: 0x71717a,
        transparent: true,
        opacity: 0.85,
      });
      const reparentEdgeMat = new THREE.LineBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.9,
      });
      const exitedEdgeMat = new THREE.LineBasicMaterial({
        color: 0x3f3f46,
        transparent: true,
        opacity: 0.3,
      });

      const dummy = new THREE.Object3D();
      const tmpColor = new THREE.Color();

      let isVisible = !document.hidden;
      let inViewport = true;

      const clearEdges = () => {
        while (edgeGroup.children.length > 0) {
          const child = edgeGroup.children[0];
          edgeGroup.remove(child);
          child.geometry?.dispose();
        }
      };

      const renderScene = () => {
        if (disposed || !isVisible || !inViewport) return;
        const { state: st, highlight: hl } = stateRef.current;
        const graph = getProcessSceneGraph(st);
        const hlSet = new Set((hl || []).map(String));

        const count = Math.min(graph.nodes.length, MAX_PROCS);
        instanced.count = count;

        for (let idx = 0; idx < count; idx += 1) {
          const node = graph.nodes[idx];
          dummy.position.set(node.position[0], node.position[1], node.position[2]);
          const isHl =
            hlSet.has(String(node.pid)) ||
            hlSet.has(`pid-${node.pid}`) ||
            hlSet.has(`pgid-${node.pgid}`) ||
            hlSet.has(node.name);
          dummy.scale.setScalar(node.state === 'X' ? 0.65 : isHl ? 1.18 : 1.0);
          dummy.updateMatrix();
          instanced.setMatrixAt(idx, dummy.matrix);

          tmpColor.setHex(STATE_HEX[node.state] ?? 0x38bdf8);
          instanced.setColorAt(idx, tmpColor);
        }
        instanced.instanceMatrix.needsUpdate = true;
        if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

        clearEdges();
        graph.edges.forEach((edge) => {
          const p1 = new THREE.Vector3(...edge.from.position);
          const p2 = new THREE.Vector3(...edge.to.position);
          const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
          const mat = edge.isExited
            ? exitedEdgeMat
            : edge.isReparented
              ? reparentEdgeMat
              : normalEdgeMat;
          edgeGroup.add(new THREE.Line(geo, mat));
        });

        renderer.render(scene, camera);
      };

      renderRef.current = renderScene;

      const onVisibility = () => {
        isVisible = !document.hidden;
        if (isVisible) renderScene();
      };
      document.addEventListener('visibilitychange', onVisibility);

      let observer = null;
      if (typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            inViewport = entries[0]?.isIntersecting ?? true;
            if (inViewport) renderScene();
          },
          { threshold: 0.05 }
        );
        observer.observe(host);
      }

      const onResize = () => {
        if (disposed || !host) return;
        const w = host.clientWidth || 560;
        const h = host.clientHeight || 310;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderScene();
      };
      window.addEventListener('resize', onResize);

      renderScene();

      cleanup = () => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        if (observer) observer.disconnect();
        clearEdges();
        nodeGeo.dispose();
        nodeMat.dispose();
        normalEdgeMat.dispose();
        reparentEdgeMat.dispose();
        exitedEdgeMat.dispose();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    });

    return () => {
      disposed = true;
      renderRef.current = null;
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (renderRef.current) renderRef.current();
  }, [state, highlight, reducedMotion]);

  return (
    <div
      ref={hostRef}
      className="w-full h-[310px] rounded-[var(--radius-md)] bg-[#050505] border border-border-subtle overflow-hidden"
      aria-label="Interactive 3D process and signal tree"
    />
  );
}
