import { BASH_AND_GIT_LABS } from './labs/bashAndGit.js';
import { CONTAINER_AND_K8S_LABS } from './labs/containersAndK8s.js';
import { NET_AND_SSH_LABS } from './labs/netAndSsh.js';
import { FS_AND_PERMS_LABS } from './labs/fsAndPerms.js';

// 36 verified Break & Fix Lab drills covering all 8 core CLI/SRE domains.
export const BREAK_FIX_LABS = [
  ...BASH_AND_GIT_LABS,
  ...CONTAINER_AND_K8S_LABS,
  ...NET_AND_SSH_LABS,
  ...FS_AND_PERMS_LABS,
];

function normalizeCmd(cmd) {
  return String(cmd || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function validateLabCommand(lab, candidate) {
  if (!lab || !Array.isArray(lab.acceptedCommands)) return false;
  const norm = normalizeCmd(candidate);
  return lab.acceptedCommands.some((acc) => normalizeCmd(acc) === norm);
}

export default BREAK_FIX_LABS;
