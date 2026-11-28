'use client';
import { db } from './db/index.js';

export const ONBOARDING_STORAGE_KEY = 'ca_onboarding_done';
export const ONBOARDING_META_KEY = 'onboarding_state';
export const ONBOARDING_OPEN_EVENT = 'commandatlas:open-onboarding';

export const ONBOARDING_GOALS = [
  {
    id: 'student',
    title: 'Student',
    badge: 'Guided',
    description: 'Build core Linux & terminal fluency with comfortable spacing and curated paths.',
    starterPack: 'linux',
    starterPackLabel: 'Linux Pack',
    density: 'comfortable',
    textSize: 'md',
    startHref: '/learning',
    startLabel: 'Start Learning Paths',
  },
  {
    id: 'professional',
    title: 'Professional',
    badge: 'Balanced',
    description: 'Daily CLI lookup, workflows, and real-world Git / DevOps scenarios.',
    starterPack: 'git',
    starterPackLabel: 'Git Pack',
    density: 'comfortable',
    textSize: 'md',
    startHref: '/practice/all',
    startLabel: 'Open Practice Problems',
  },
  {
    id: 'senior',
    title: 'Senior / SRE',
    badge: 'High Density',
    description: 'Compact spacing, keyboard speed, command comparison, and production packs.',
    starterPack: 'kubernetes',
    starterPackLabel: 'Kubernetes Pack',
    density: 'compact',
    textSize: 'sm',
    startHref: '/compare',
    startLabel: 'Compare Commands',
  },
];

export function getOnboardingGoal(goalId) {
  return ONBOARDING_GOALS.find((g) => g.id === goalId) || ONBOARDING_GOALS[1];
}

export function hasCompletedOnboardingSync() {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== null;
  } catch {
    return true;
  }
}

export async function getOnboardingState() {
  try {
    const row = await db.meta.get(ONBOARDING_META_KEY);
    if (row?.value) return row.value;
  } catch {
    // IndexedDB unavailable
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
  }
  return null;
}

export async function saveOnboardingState(state) {
  const payload = {
    goalId: state?.goalId || 'professional',
    density: state?.density === 'compact' ? 'compact' : 'comfortable',
    starterPack: state?.starterPack || 'linux',
    completedAt: state?.completedAt || new Date().toISOString(),
    skipped: Boolean(state?.skipped),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }

  try {
    await db.meta.put({ key: ONBOARDING_META_KEY, value: payload });
  } catch {
    // ignore
  }
  return payload;
}

export function openOnboardingWizard() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ONBOARDING_OPEN_EVENT));
}
