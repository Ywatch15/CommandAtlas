// Batch 2: ten production-grade system-design blueprints (#11 - #20).
//
// Each blueprint provides: id, number, title, subtitle, category, difficulty, sloP99Ms,
// availability, visualizerKey, nodes (8-11), edges, buildSteps (5 stages), failurePresets (3),
// quiz (4 mixed mcq / multi / predict / fix) and interviewQuestions (3-4).
// The sources are split across batch2/part*.js only to keep files reviewable; they are plain
// data objects built with the helpers in ./helpers.js (no TODO stubs).
//
// Every commandRef / errorRef / taskRef / workflowRef / visualRef is validated by
// src/system-design/slugAudit.js against the CommandAtlas JSON export snapshot.
// No blueprint links to /sandboxes/* (the export has zero sandboxes); visuals are referenced by
// `visualizerKey` from: bash, commandGraph, docker, kernel, kubectl, networking, permissions,
// sshDag, storageDag, unix.

import { DESIGN_11, DESIGN_12 } from './batch2/partA';
import { DESIGN_13, DESIGN_14 } from './batch2/partB';
import { DESIGN_15, DESIGN_16 } from './batch2/partC';
import { DESIGN_17, DESIGN_18 } from './batch2/partD';
import { DESIGN_19, DESIGN_20 } from './batch2/partE';

export const DESIGNS_11_TO_20 = [
  DESIGN_11,
  DESIGN_12,
  DESIGN_13,
  DESIGN_14,
  DESIGN_15,
  DESIGN_16,
  DESIGN_17,
  DESIGN_18,
  DESIGN_19,
  DESIGN_20,
];
