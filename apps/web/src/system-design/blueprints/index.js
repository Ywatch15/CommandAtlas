// Registry: ALL_SYSTEM_DESIGNS contains #01-#30 (Batch 1 + Batch 2 + Batch 3).

import { DESIGNS_01_TO_10 } from './designs01To10';
import { DESIGNS_11_TO_20 } from './designs11To20';
import { DESIGNS_21_TO_30 } from './designs21To30';
import { readString, SDP_KEYS } from '../storage';

export const ALL_SYSTEM_DESIGNS = [
  ...DESIGNS_01_TO_10,
  ...DESIGNS_11_TO_20,
  ...DESIGNS_21_TO_30,
].sort((a, b) => a.number - b.number);

// #01 stays the default whenever it exists.
export const DEFAULT_DESIGN_ID = (
  ALL_SYSTEM_DESIGNS.find((d) => d.number === 1) || ALL_SYSTEM_DESIGNS[0]
).id;

export function getDesignById(id) {
  return ALL_SYSTEM_DESIGNS.find((d) => d.id === id) || null;
}

// Last selected blueprint from localStorage (SSR-safe; falls back to the default).
export function resolveInitialDesignId() {
  const saved = readString(SDP_KEYS.lastDesign, null);
  return saved && getDesignById(saved) ? saved : DEFAULT_DESIGN_ID;
}

export function padNumber(n) {
  return String(n).padStart(2, '0');
}

export { DESIGNS_01_TO_10, DESIGNS_11_TO_20, DESIGNS_21_TO_30 };
