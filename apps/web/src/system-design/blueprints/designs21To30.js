// Batch 3: ten production-grade system-design blueprints (#21 - #30).
// Normalizes Batch 3 step/interview fields into the Batch 2 SystemDesignLab schema
// so #01-#30 share one consistent UI without modifying part1..part5.js.

import { DESIGN_21, DESIGN_22 } from './batch3/part1';
import { DESIGN_23, DESIGN_24 } from './batch3/part2';
import { DESIGN_25, DESIGN_26 } from './batch3/part3';
import { DESIGN_27, DESIGN_28 } from './batch3/part4';
import { DESIGN_29, DESIGN_30 } from './batch3/part5';

function normalizeDesign(raw) {
  return {
    ...raw,
    buildSteps: (raw.buildSteps || []).map((s, idx) => ({
      id: s.id || `step-${idx + 1}`,
      stage: s.stage || s.title || `Stage ${idx + 1}`,
      title: s.title || `Stage ${idx + 1}`,
      goal: s.goal || s.summary || '',
      bullets: Array.isArray(s.bullets) ? s.bullets : [],
      math: s.math || '',
      commandRef: s.commandRef || (Array.isArray(s.commandRefs) ? s.commandRefs[0] : '') || '',
      example: s.example || '',
    })),
    failurePresets: (raw.failurePresets || []).map((p) => ({
      ...p,
      runbook: p.runbook || p.symptom || '',
    })),
    interviewQuestions: (raw.interviewQuestions || []).map((q) => ({
      ...q,
      followUpBranch:
        typeof q.followUpBranch === 'string'
          ? {
              trigger: 'Follow-up probe',
              ask: q.followUpBranch,
              goodSignal: 'Concrete trade-off, bottleneck, and mitigation named.',
            }
          : q.followUpBranch,
    })),
  };
}

export const DESIGNS_21_TO_30 = [
  DESIGN_21,
  DESIGN_22,
  DESIGN_23,
  DESIGN_24,
  DESIGN_25,
  DESIGN_26,
  DESIGN_27,
  DESIGN_28,
  DESIGN_29,
  DESIGN_30,
].map(normalizeDesign);

export default DESIGNS_21_TO_30;
