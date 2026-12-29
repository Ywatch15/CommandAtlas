import s1 from './incidents/s1-port-conflict';
import s2 from './incidents/s2-k8s-oomkilled';
import s3 from './incidents/s3-disk-full';
import s4 from './incidents/s4-ssh-lockout';
import s5 from './incidents/s5-immutable-config';
import s6 from './incidents/s6-git-diverged';
import { CONTAINER_SCENARIOS } from './scenarios/containers.js';
import { NETWORKING_SCENARIOS } from './scenarios/networking.js';
import { LINUX_SCENARIOS } from './scenarios/linux.js';
import { GIT_AND_SSH_SCENARIOS } from './scenarios/gitAndSsh.js';

// 24 complete, stateful SRE incident scenarios (#1–#24).
export const SCENARIOS = [
  s1,
  s2,
  s3,
  s4,
  s5,
  s6,
  ...CONTAINER_SCENARIOS,
  ...NETWORKING_SCENARIOS,
  ...LINUX_SCENARIOS,
  ...GIT_AND_SSH_SCENARIOS,
];

export function getScenario(id) {
  const sc = SCENARIOS.find((s) => s.id === id);
  if (!sc) throw new Error('Unknown scenario: ' + id);
  return sc;
}

export const SCENARIO_IDS = SCENARIOS.map((s) => s.id);
