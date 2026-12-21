/**
 * Pure deterministic simulator for the `permission-cube` engine.
 * (state, operation) -> newState — zero DOM, zero randomness, zero time.
 */

export const ROLES = ['owner', 'group', 'other'];
export const BITS = ['r', 'w', 'x'];
export const SPECIAL_KEYS = ['setuid', 'setgid', 'sticky'];

export function createInitialPermissionState() {
  return {
    owner: { r: true, w: true, x: false },
    group: { r: true, w: false, x: false },
    other: { r: true, w: false, x: false },
    special: { setuid: false, setgid: false, sticky: false },
    umask: { owner: 0, group: 2, other: 2 }, // default 022
    lastCommand: 'init 644',
  };
}

export function cloneState(state) {
  return {
    owner: { ...state.owner },
    group: { ...state.group },
    other: { ...state.other },
    special: { ...state.special },
    umask: { ...state.umask },
    lastCommand: state.lastCommand,
  };
}

function roleToOctal(roleObj) {
  return (roleObj.r ? 4 : 0) + (roleObj.w ? 2 : 0) + (roleObj.x ? 1 : 0);
}

function octalToRole(n) {
  return {
    r: Boolean(n & 4),
    w: Boolean(n & 2),
    x: Boolean(n & 1),
  };
}

export function toOctal(state, { includeLeadingZero = false } = {}) {
  const spec =
    (state.special.setuid ? 4 : 0) +
    (state.special.setgid ? 2 : 0) +
    (state.special.sticky ? 1 : 0);
  const o = roleToOctal(state.owner);
  const g = roleToOctal(state.group);
  const t = roleToOctal(state.other);
  if (spec > 0) return `${spec}${o}${g}${t}`;
  return includeLeadingZero ? `0${o}${g}${t}` : `${o}${g}${t}`;
}

export function toSymbolic(state) {
  const fmtRole = (roleObj, specActive, specChar) => {
    const r = roleObj.r ? 'r' : '-';
    const w = roleObj.w ? 'w' : '-';
    let x = roleObj.x ? 'x' : '-';
    if (specActive) {
      x = roleObj.x ? specChar : specChar.toUpperCase();
    }
    return `${r}${w}${x}`;
  };
  return (
    fmtRole(state.owner, state.special.setuid, 's') +
    fmtRole(state.group, state.special.setgid, 's') +
    fmtRole(state.other, state.special.sticky, 't')
  );
}

function applyOctalMode(next, modeStr) {
  if (!/^[0-7]{3,4}$/.test(modeStr)) {
    throw new Error(`Invalid octal mode: "${modeStr}"`);
  }
  const padded = modeStr.length === 3 ? `0${modeStr}` : modeStr;
  const spec = Number.parseInt(padded[0], 8);
  next.special.setuid = Boolean(spec & 4);
  next.special.setgid = Boolean(spec & 2);
  next.special.sticky = Boolean(spec & 1);
  next.owner = octalToRole(Number.parseInt(padded[1], 8));
  next.group = octalToRole(Number.parseInt(padded[2], 8));
  next.other = octalToRole(Number.parseInt(padded[3], 8));
}

function applySymbolicClause(next, clause) {
  const match = clause.match(/^([ugoa]*)([+\-=])([rwxst]*)$/);
  if (!match) {
    throw new Error(`Invalid symbolic chmod clause: "${clause}"`);
  }
  const whoRaw = match[1] || 'a';
  const op = match[2];
  const permsRaw = match[3];

  const targetRoles = [];
  if (whoRaw.includes('a') || whoRaw.includes('u')) targetRoles.push('owner');
  if (whoRaw.includes('a') || whoRaw.includes('g')) targetRoles.push('group');
  if (whoRaw.includes('a') || whoRaw.includes('o')) targetRoles.push('other');

  const hasR = permsRaw.includes('r');
  const hasW = permsRaw.includes('w');
  const hasX = permsRaw.includes('x');
  const hasS = permsRaw.includes('s');
  const hasT = permsRaw.includes('t');

  for (const role of targetRoles) {
    if (op === '=') {
      next[role] = { r: hasR, w: hasW, x: hasX };
      if (role === 'owner') next.special.setuid = hasS;
      if (role === 'group') next.special.setgid = hasS;
      if (role === 'other') next.special.sticky = hasT;
    } else {
      const val = op === '+';
      if (hasR) next[role].r = val;
      if (hasW) next[role].w = val;
      if (hasX) next[role].x = val;
      if (hasS && role === 'owner') next.special.setuid = val;
      if (hasS && role === 'group') next.special.setgid = val;
      if (hasT && role === 'other') next.special.sticky = val;
    }
  }
  // Special handling when +t / -t is passed without explicit o (e.g. chmod +t)
  if (!whoRaw.includes('o') && whoRaw === 'a' && hasT) {
    if (op === '=') next.special.sticky = true;
    else next.special.sticky = op === '+';
  }
}

export function stepPermissionCube(state, op) {
  const base = state ? cloneState(state) : createInitialPermissionState();
  const rawOp = String(op || '').trim();
  if (!rawOp) {
    throw new Error('Empty operation');
  }

  const parts = rawOp.split(/\s+/);
  const verb = parts[0];

  if (verb === 'init') {
    const mode = parts[1] || '644';
    applyOctalMode(base, mode);
    base.lastCommand = rawOp;
    return base;
  }

  if (verb === 'chmod') {
    const spec = parts[1];
    if (!spec) throw new Error('chmod requires a mode argument');
    if (/^[0-7]{3,4}$/.test(spec)) {
      applyOctalMode(base, spec);
    } else {
      const clauses = spec.split(',').filter(Boolean);
      if (clauses.length === 0) throw new Error(`Invalid chmod spec: "${spec}"`);
      for (const clause of clauses) {
        applySymbolicClause(base, clause);
      }
    }
    base.lastCommand = rawOp;
    return base;
  }

  if (verb === 'umask') {
    const maskStr = parts[1];
    if (!maskStr || !/^[0-7]{3,4}$/.test(maskStr)) {
      throw new Error(`Invalid umask: "${maskStr || ''}"`);
    }
    const padded = maskStr.length === 3 ? `0${maskStr}` : maskStr;
    base.umask = {
      owner: Number.parseInt(padded[1], 8),
      group: Number.parseInt(padded[2], 8),
      other: Number.parseInt(padded[3], 8),
    };
    base.lastCommand = rawOp;
    return base;
  }

  if (verb === 'create-file' || verb === 'touch') {
    const baseMode = parts[1] || '666';
    if (!/^[0-7]{3,4}$/.test(baseMode)) {
      throw new Error(`Invalid base mode for ${verb}: "${baseMode}"`);
    }
    const padded = baseMode.length === 3 ? `0${baseMode}` : baseMode;
    const rawO = Number.parseInt(padded[1], 8);
    const rawG = Number.parseInt(padded[2], 8);
    const rawT = Number.parseInt(padded[3], 8);

    base.special = { setuid: false, setgid: false, sticky: false };
    base.owner = octalToRole(rawO & ~base.umask.owner);
    base.group = octalToRole(rawG & ~base.umask.group);
    base.other = octalToRole(rawT & ~base.umask.other);
    base.lastCommand = rawOp;
    return base;
  }

  if (verb === 'toggle') {
    const role = parts[1];
    const bit = parts[2];
    if (role === 'special' && SPECIAL_KEYS.includes(bit)) {
      base.special[bit] = !base.special[bit];
      base.lastCommand = `chmod ${toOctal(base, { includeLeadingZero: true })} file`;
      return base;
    }
    if (ROLES.includes(role) && BITS.includes(bit)) {
      base[role][bit] = !base[role][bit];
      base.lastCommand = `chmod ${toOctal(base)} file`;
      return base;
    }
    throw new Error(`Invalid toggle target: "${role} ${bit}"`);
  }

  throw new Error(`Unknown permission-cube operation: "${rawOp}"`);
}

export function describePermissionState(state) {
  const octal = toOctal(state);
  const sym = toSymbolic(state);
  const umaskStr = `0${state.umask.owner}${state.umask.group}${state.umask.other}`;
  return `Mode ${octal} (${sym}), umask ${umaskStr}. Last: ${state.lastCommand}`;
}

export function getPermissionSceneGraph(state) {
  const cubes = [];
  ROLES.forEach((role, rIdx) => {
    BITS.forEach((bit, bIdx) => {
      cubes.push({
        id: `${role}-${bit}`,
        role,
        bit,
        active: Boolean(state[role][bit]),
        position: [(bIdx - 1) * 1.4, (1 - rIdx) * 1.4, 0],
      });
    });
  });

  const specialRing = SPECIAL_KEYS.map((key, idx) => ({
    id: key,
    active: Boolean(state.special[key]),
    position: [(idx - 1) * 1.4, -2.5, 0],
  }));

  return {
    cubes,
    specialRing,
    octal: toOctal(state),
    symbolic: toSymbolic(state),
  };
}

export const permissionCubeEngine = {
  id: 'permission-cube',
  name: 'Permission Cube',
  description: '3x3 Unix permission matrix (owner/group/other × r/w/x), special bits, and umask.',
  createInitialState: createInitialPermissionState,
  step: stepPermissionCube,
  describeState: describePermissionState,
  getSceneGraph: getPermissionSceneGraph,
};
