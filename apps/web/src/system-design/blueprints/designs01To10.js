// Batch 1 (#01 - #10) slot.
//
// Batch 1 was NOT present in this workspace (it only contained the bare Next.js starter), and this
// delivery is scoped to Batch 2 only. The registry (./index.js) imports `DESIGNS_01_TO_10` from this
// file, so dropping your existing Batch 1 export here - unchanged - makes pills 01-10 appear and
// makes #01 the default blueprint. Until then the Lab opens on the first available blueprint.
//
// Expected shape: same schema as designs11To20.js with `number` 1..10.

export const DESIGNS_01_TO_10 = [];
