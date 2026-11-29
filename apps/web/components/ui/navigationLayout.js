/**
 * Pure geometry and active-route helpers for navigation menus.
 * Shared across UI components and Node tests.
 */

export function getRadialItemOffset(index, total) {
  const count = Math.max(1, total);
  const angleDeg = -90 + (index * 360) / count;
  const angleRad = (angleDeg * Math.PI) / 180;
  const ux = Number(Math.cos(angleRad).toFixed(4));
  const uy = Number(Math.sin(angleRad).toFixed(4));
  return {
    angleDeg,
    ux,
    uy,
    transform: `translate(calc(${ux} * min(122px, 33vw)), calc(${uy} * min(122px, 33vw)))`,
  };
}

export function isRouteActive(pathname, item) {
  if (!pathname || !item?.href) return false;
  if (pathname === item.href) return true;
  if (item.matchPrefix && pathname.startsWith(item.matchPrefix)) return true;
  if (Array.isArray(item.matchPrefixes)) {
    return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
  }
  const baseHref = item.href.replace(/\/all$/, '');
  if (baseHref && baseHref !== '/' && pathname.startsWith(`${baseHref}/`)) return true;
  return false;
}
