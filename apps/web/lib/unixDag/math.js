// Tiny 3D camera + colour helpers. No WebGL, no dependencies.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Build a camera: yaw (around Y), pitch (tilt down), zoom, pan, viewport size. */
export function makeCamera({ yaw, pitch, zoom, panX, panY, width, height }) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const base = Math.min(width / 1500, height / 900);
  const D = 2600; // perspective distance

  // rotation only (also used for face normals)
  const rotate = (x, y, z) => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    return [x1, y * cp + z1 * sp, z1 * cp - y * sp];
  };

  const project = (x, y, z) => {
    const [rx, ry, rz] = rotate(x, y - 46, z);
    const s = (D / (D + rz)) * base * zoom;
    return { x: width / 2 + panX + rx * s, y: height / 2 + panY - ry * s, z: rz, s };
  };

  return { project, rotate, scale: base * zoom };
}

/** Cubic bezier point + tangent in 2D. */
export function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
  const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
  return { x, y };
}

/* ---------- colour helpers ---------- */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) =>
  '#' +
  c
    .map((v) =>
      Math.round(clamp(v, 0, 255))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');

/** mix(color, other, t) – t=0 returns color, t=1 returns other. */
export function mix(a, b, t) {
  const A = hex(a),
    B = hex(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);
