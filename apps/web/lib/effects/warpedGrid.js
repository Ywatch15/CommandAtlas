/**
 * Warped Canvas-2D dot grid behind the Home hero.
 * - Desktop 1024px+ with hover/fine pointer only; static CSS fallback elsewhere.
 * - Pauses when hero is off-screen (IntersectionObserver) or tab is hidden.
 * - Caps DPR at 2 and throttles to ~30fps if draw frame time exceeds 12ms.
 */
export function initWarpedGrid(canvas, { container, onModeChange } = {}) {
  if (typeof window === 'undefined' || !canvas) {
    return { destroy() {} };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy() {} };

  const target = container || canvas.parentElement || canvas;
  let rafId = null;
  let destroyed = false;
  let inView = true;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rectLeft = 0;
  let rectTop = 0;

  let ptrX = -9999;
  let ptrY = -9999;
  let ptrActive = false;
  const ripples = [];

  let throttled30 = false;
  let lastDrawTs = 0;
  let dotColor = 'rgba(255, 255, 255, 0.12)';
  let accentRgb = '59, 130, 246';

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const border = cs.getPropertyValue('--border-subtle').trim();
    if (border) dotColor = border;
    const accent = cs.getPropertyValue('--accent-primary').trim();
    if (accent && accent.startsWith('#') && accent.length === 7) {
      const r = parseInt(accent.slice(1, 3), 16);
      const g = parseInt(accent.slice(3, 5), 16);
      const b = parseInt(accent.slice(5, 7), 16);
      if (!Number.isNaN(r)) accentRgb = `${r}, ${g}, ${b}`;
    }
  }

  function updateRect() {
    const r = target.getBoundingClientRect();
    rectLeft = r.left;
    rectTop = r.top;
    const nextW = Math.max(1, Math.round(r.width));
    const nextH = Math.max(1, Math.round(r.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextW !== width || nextH !== height || nextDpr !== dpr) {
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function isEligible() {
    if (document.hidden || !inView) return false;
    if (window.innerWidth < 1024) return false;
    if (
      typeof window.matchMedia === 'function' &&
      (!window.matchMedia('(hover: hover)').matches ||
        window.matchMedia('(pointer: coarse)').matches)
    ) {
      return false;
    }
    return true;
  }

  function drawFrame(now) {
    rafId = null;
    if (destroyed || !isEligible()) return;

    if (throttled30 && now - lastDrawTs < 32) {
      rafId = requestAnimationFrame(drawFrame);
      return;
    }

    const t0 = performance.now();
    lastDrawTs = now;
    ctx.clearRect(0, 0, width, height);

    const spacing = 28;
    const radius = 150;
    const maxPull = 16;

    // Prune expired ripples
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      if (now - ripples[i].t > 700) ripples.splice(i, 1);
    }

    // Subtle pointer glow
    if (ptrActive) {
      const grad = ctx.createRadialGradient(ptrX, ptrY, 0, ptrX, ptrY, radius * 1.15);
      grad.addColorStop(0, `rgba(${accentRgb}, 0.16)`);
      grad.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = dotColor;
    for (let gx = spacing / 2; gx < width; gx += spacing) {
      for (let gy = spacing / 2; gy < height; gy += spacing) {
        let dx = 0;
        let dy = 0;

        if (ptrActive) {
          const vx = ptrX - gx;
          const vy = ptrY - gy;
          const distSq = vx * vx + vy * vy;
          if (distSq > 1 && distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / radius;
            const pull = falloff * falloff * maxPull;
            dx += (vx / dist) * pull;
            dy += (vy / dist) * pull;
          }
        }

        for (let i = 0; i < ripples.length; i += 1) {
          const rp = ripples[i];
          const age = (now - rp.t) / 700;
          const waveR = age * 220;
          const rx = gx - rp.x;
          const ry = gy - rp.y;
          const rDist = Math.sqrt(rx * rx + ry * ry) || 1;
          const band = Math.abs(rDist - waveR);
          if (band < 36) {
            const amp = (1 - band / 36) * (1 - age) * 10;
            dx += (rx / rDist) * amp;
            dy += (ry / rDist) * amp;
          }
        }

        ctx.beginPath();
        ctx.arc(gx + dx, gy + dy, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const elapsed = performance.now() - t0;
    if (elapsed > 12) throttled30 = true;

    if (ptrActive || ripples.length > 0) {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  function schedule() {
    if (destroyed || rafId !== null || !isEligible()) return;
    rafId = requestAnimationFrame(drawFrame);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  const onPointerMove = (e) => {
    ptrX = e.clientX - rectLeft;
    ptrY = e.clientY - rectTop;
    ptrActive = ptrX >= -40 && ptrY >= -40 && ptrX <= width + 40 && ptrY <= height + 40;
    schedule();
  };

  const onPointerLeave = () => {
    ptrActive = false;
    schedule();
  };

  const onClick = (e) => {
    if (!isEligible()) return;
    ripples.push({
      x: e.clientX - rectLeft,
      y: e.clientY - rectTop,
      t: performance.now(),
    });
    schedule();
  };

  const onScrollOrResize = () => {
    updateRect();
    if (typeof onModeChange === 'function') onModeChange(isEligible());
    if (isEligible()) {
      schedule();
    } else {
      stopLoop();
    }
  };

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else schedule();
  };

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(onScrollOrResize);
    ro.observe(target);
  }

  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) schedule();
        else stopLoop();
      },
      { threshold: 0 }
    );
    io.observe(target);
  }

  readColors();
  updateRect();
  if (isEligible()) {
    schedule();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  target.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('click', onClick, { passive: true });
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  return {
    destroy() {
      destroyed = true;
      stopLoop();
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
