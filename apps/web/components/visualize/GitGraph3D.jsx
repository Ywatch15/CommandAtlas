'use client';

import React, { useEffect, useRef } from 'react';
import { getGitSceneGraph } from '@/lib/visualize/engines/gitGraph.js';

const LANE_HEX = [0xa3e635, 0x38bdf8, 0xfacc15, 0xf472b6];

/**
 * Lazy-loaded Three.js renderer for `git-graph`.
 * Uses InstancedMesh for commit spheres, shared geometries/materials,
 * DPR capped at 2, on-demand rendering, visibility/intersection pause,
 * and full GPU disposal on unmount.
 */
export default function GitGraph3D({ state, highlight = [], reducedMotion = false }) {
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
      camera.position.set(0, 1.4, 8.2);
      camera.lookAt(0, -0.4, 0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.75);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(4, 7, 8);
      scene.add(ambient, dir);

      const MAX_COMMITS = 64;
      const sphereGeo = new THREE.SphereGeometry(0.34, 24, 18);
      const sphereMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.15 });
      const instanced = new THREE.InstancedMesh(sphereGeo, sphereMat, MAX_COMMITS);
      scene.add(instanced);

      const haloGeo = new THREE.TorusGeometry(0.5, 0.06, 12, 28);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        emissive: 0x365314,
        roughness: 0.25,
      });
      const headHalo = new THREE.Mesh(haloGeo, haloMat);
      scene.add(headHalo);

      const edgeGroup = new THREE.Group();
      scene.add(edgeGroup);

      const edgeMats = LANE_HEX.map(
        (hex) => new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.85 })
      );
      const orphanEdgeMat = new THREE.LineBasicMaterial({
        color: 0x52525b,
        transparent: true,
        opacity: 0.35,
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
        const graph = getGitSceneGraph(st);
        const hlSet = new Set(hl || []);

        const count = Math.min(graph.nodes.length, MAX_COMMITS);
        instanced.count = count;

        // Adjust camera distance gently for wider graphs
        const span = Math.max(6, count * 1.15);
        camera.position.z = Math.min(15, Math.max(7.5, span * 0.88));

        for (let idx = 0; idx < count; idx += 1) {
          const node = graph.nodes[idx];
          dummy.position.set(node.position[0], node.position[1], node.position[2]);
          const isHl = hlSet.has(node.id) || node.branchLabels.some((b) => hlSet.has(b));
          dummy.scale.setScalar(node.isOrphaned ? 0.65 : isHl ? 1.2 : 1.0);
          dummy.updateMatrix();
          instanced.setMatrixAt(idx, dummy.matrix);

          if (node.isOrphaned) {
            tmpColor.setHex(0x3f3f46);
          } else if (isHl) {
            tmpColor.setHex(0xfacc15);
          } else {
            tmpColor.setHex(LANE_HEX[node.lane % LANE_HEX.length]);
          }
          instanced.setColorAt(idx, tmpColor);

          if (node.isHead) {
            headHalo.position.set(node.position[0], node.position[1], node.position[2]);
            headHalo.visible = true;
          }
        }
        instanced.instanceMatrix.needsUpdate = true;
        if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

        clearEdges();
        graph.edges.forEach((edge) => {
          const p1 = new THREE.Vector3(...edge.from.position);
          const p2 = new THREE.Vector3(...edge.to.position);
          const mid = new THREE.Vector3(
            (p1.x + p2.x) * 0.5,
            (p1.y + p2.y) * 0.5 + (edge.isMergeEdge ? 0.25 : 0),
            (p1.z + p2.z) * 0.5
          );
          const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
          const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(16));
          const mat = edge.isOrphaned
            ? orphanEdgeMat
            : edgeMats[(edge.isMergeEdge ? edge.from.lane : edge.to.lane) % edgeMats.length];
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
        sphereGeo.dispose();
        sphereMat.dispose();
        haloGeo.dispose();
        haloMat.dispose();
        edgeMats.forEach((m) => m.dispose());
        orphanEdgeMat.dispose();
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
      aria-label="Interactive 3D Git commit graph"
    />
  );
}
