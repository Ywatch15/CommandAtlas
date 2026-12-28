import s1 from './incidents/s1-port-conflict';
import s2 from './incidents/s2-k8s-oomkilled';
import s3 from './incidents/s3-disk-full';
import s4 from './incidents/s4-ssh-lockout';
import s5 from './incidents/s5-immutable-config';
import s6 from './incidents/s6-git-diverged';

// Six complete, stateful incident scenarios. Each exports:
//   init()            -> fresh JSON state (mock fs, process table, ports/pods/git state in `s`)
//   handle(ctx)       -> scenario-specific command simulation (returns undefined to fall through)
//   afterCommand(ctx) -> state-driven objective detection
//   metrics(state)    -> live HUD numbers derived from state
export const SCENARIOS = [s1, s2, s3, s4, s5, s6];

export function getScenario(id) {
  const sc = SCENARIOS.find((s) => s.id === id);
  if (!sc) throw new Error('Unknown scenario: ' + id);
  return sc;
}

export const SCENARIO_IDS = SCENARIOS.map((s) => s.id);
