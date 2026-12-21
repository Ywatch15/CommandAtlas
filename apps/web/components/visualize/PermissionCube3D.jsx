'use client';

import React, { useEffect, useRef } from 'react';
import { getPermissionSceneGraph } from '@/lib/visualize/engines/permissionCube.js';

/**
 * Lazy-loaded Three.js renderer for `permission-cube`.
 * Uses InstancedMesh (9 cubelets) + shared geometries/materials, DPR capped at 2,
 * on-demand rendering, visibility/intersection pause, and full GPU disposal on unmount.
 */
export default function PermissionCube3D({ state, highlight = [], reducedMotion = false }) {
  const hostRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const stateRef = useRef({ state, highlight, reducedMotion });
  stateRef.current = { state, highlight, reducedMotion };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let disposed = false;
    let cleanup = () => {};

    import('three').then((THREE) => {
      if (disposed || !host) return;

      const width = host.clientWidth || 520;
      const height = host.clientHeight || 320;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0.8, 0.9, 6.8);
      camera.lookAt(0, -0.35, 0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.7);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(4, 6, 7);
      scene.add(ambient, dir);

      // InstancedMesh for the 3x3 permission cubelets
      const boxGeo = new THREE.BoxGeometry(0.95, 0.95, 0.65);
      const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.15 });
      const instanced = new THREE.InstancedMesh(boxGeo, boxMat, 9);
      scene.add(instanced);

      // Shared ring/torus for special bits
      const ringGeo = new THREE.TorusGeometry(0.32, 0.09, 12, 24);
      const ringOnMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
      const ringOffMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6 });
      const specialMeshes = [0, 1, 2].map((i) => {
        const m = new THREE.Mesh(ringGeo, ringOffMat);
        m.position.set((i - 1) * 1.4, -2.35, 0);
        scene.add(m);
        return m;
      });

      const dummy = new THREE.Object3D();
      const colOn = new THREE.Color(0xa3e635);
      const colOff = new THREE.Color(0x1f2937);
      const colHl = new THREE.Color(0xfacc15);

      let isVisible = !document.hidden;
      let inViewport = true;

      const renderScene = () => {
        if (disposed || !isVisible || !inViewport) return;
        const { state: st, highlight: hl } = stateRef.current;
        const graph = getPermissionSceneGraph(st);
        const hlSet = new Set(hl || []);

        graph.cubes.forEach((cube, idx) => {
          dummy.position.set(cube.position[0], cube.position[1], cube.active ? 0.22 : -0.1);
          dummy.scale.setScalar(cube.active ? 1.0 : 0.78);
          dummy.updateMatrix();
          instanced.setMatrixAt(idx, dummy.matrix);
          instanced.setColorAt(idx, hlSet.has(cube.id) ? colHl : cube.active ? colOn : colOff);
        });
        instanced.instanceMatrix.needsUpdate = true;
        if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

        graph.specialRing.forEach((sp, idx) => {
          if (specialMeshes[idx]) {
            specialMeshes[idx].material = sp.active ? ringOnMat : ringOffMat;
          }
        });

        renderer.render(scene, camera);
      };

      sceneCtxRef.current = { renderScene };

      // Simple pointer orbit + pinch/wheel zoom (bounded angle)
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let yaw = 0.12;
      let pitch = 0.14;
      let dist = 6.8;

      const updateCamera = () => {
        camera.position.set(
          Math.sin(yaw) * dist,
          Math.sin(pitch) * dist - 0.3,
          Math.cos(yaw) * dist
        );
        camera.lookAt(0, -0.35, 0);
        renderScene();
      };

      const onPointerDown = (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      };
      const onPointerMove = (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        yaw = Math.max(-0.8, Math.min(0.8, yaw - dx * 0.008));
        pitch = Math.max(-0.5, Math.min(0.6, pitch + dy * 0.008));
        updateCamera();
      };
      const onPointerUp = () => {
        dragging = false;
      };
      const onDblClick = () => {
        yaw = 0.12;
        pitch = 0.14;
        dist = 6.8;
        updateCamera();
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('dblclick', onDblClick);

      const onVis = () => {
        isVisible = !document.hidden;
        if (isVisible) renderScene();
      };
      document.addEventListener('visibilitychange', onVis);

      let io = null;
      if (typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver((entries) => {
          inViewport = entries.some((en) => en.isIntersecting);
          if (inViewport) renderScene();
        });
        io.observe(host);
      }

      const onResize = () => {
        if (!host) return;
        const w = host.clientWidth || 520;
        const h = host.clientHeight || 320;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderScene();
      };
      window.addEventListener('resize', onResize);

      updateCamera();

      cleanup = () => {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('dblclick', onDblClick);
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('resize', onResize);
        if (io) io.disconnect();
        boxGeo.dispose();
        boxMat.dispose();
        ringGeo.dispose();
        ringOnMat.dispose();
        ringOffMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      };
    });

    return () => {
      disposed = true;
      sceneCtxRef.current = null;
      cleanup();
    };
  }, []);

  useEffect(() => {
    sceneCtxRef.current?.renderScene?.();
  }, [state, highlight, reducedMotion]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="w-full h-[310px] rounded-[var(--radius-md)] bg-[#050505] border border-border-subtle overflow-hidden"
    />
  );
}
