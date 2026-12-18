/**
 * Pure deterministic Command Builder assembler & state resolver.
 * Shared between build-time validation (03-validate.js) and client UI (/build/[slug]).
 * No AI, no DOM, no network.
 */

const SHELL_UNSAFE_RE = /[\s'"$*?[\]();&|<>`!]/;
const SINGLE_SHORT_FLAG_RE = /^-[a-zA-Z0-9]$/;

/**
 * Quotes a shell value according to quoteMode ('auto' | 'always' | 'never').
 * Embedded single quotes are escaped as '\''.
 */
export function quoteShellValue(rawValue, quoteMode = 'auto') {
  const str = rawValue === undefined || rawValue === null ? '' : String(rawValue);
  if (quoteMode === 'never') {
    return str;
  }
  const needsQuotes = quoteMode === 'always' || str === '' || SHELL_UNSAFE_RE.test(str);
  if (!needsQuotes) {
    return str;
  }
  return `'${str.replace(/'/g, "'\\''")}'`;
}

function isValueActive(opt, val) {
  if (val === undefined || val === null) return false;
  if (opt?.takesValue) {
    return String(val) !== '';
  }
  return Boolean(val);
}

/**
 * Resolves `requires` (auto-selecting missing dependencies) and `conflictsWith`
 * (disabling conflicting options with reason tooltips).
 */
export function resolveBuilderState(builder, rawValues = {}) {
  const options = Array.isArray(builder?.options) ? builder.options : [];
  const optMap = new Map(options.map((o) => [o.id, o]));
  const values = { ...(rawValues && typeof rawValues === 'object' ? rawValues : {}) };
  const appliedRequires = [];

  // Iteratively resolve transitive requires (bounded by options.length)
  for (let pass = 0; pass < options.length; pass += 1) {
    let changed = false;
    for (const opt of options) {
      if (!isValueActive(opt, values[opt.id])) continue;
      const reqs = Array.isArray(opt.requires) ? opt.requires : [];
      for (const reqId of reqs) {
        const reqOpt = optMap.get(reqId);
        if (!reqOpt) continue;
        if (!isValueActive(reqOpt, values[reqId])) {
          if (reqOpt.takesValue) {
            values[reqId] = reqOpt.valuePlaceholder || 'value';
          } else {
            values[reqId] = true;
          }
          appliedRequires.push({
            fromId: opt.id,
            fromLabel: opt.label || opt.flag || opt.long || opt.id,
            requiredId: reqId,
            requiredLabel: reqOpt.label || reqOpt.flag || reqOpt.long || reqId,
          });
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Compute conflictsWith disables in declaration order (earlier active option wins)
  const disabledByConflict = {};
  for (const opt of options) {
    if (disabledByConflict[opt.id]) continue;
    if (!isValueActive(opt, values[opt.id])) continue;
    const conflicts = Array.isArray(opt.conflictsWith) ? opt.conflictsWith : [];
    for (const conflictId of conflicts) {
      const target = optMap.get(conflictId);
      if (!target) continue;
      if (!disabledByConflict[conflictId]) {
        disabledByConflict[conflictId] =
          `Conflicts with ${opt.label || opt.flag || opt.long || opt.id}`;
      }
    }
    // Also mark any later option that lists this active option in its conflictsWith
    for (const other of options) {
      if (other.id === opt.id || disabledByConflict[other.id]) continue;
      if (Array.isArray(other.conflictsWith) && other.conflictsWith.includes(opt.id)) {
        disabledByConflict[other.id] =
          `Conflicts with ${opt.label || opt.flag || opt.long || opt.id}`;
      }
    }
  }

  return { values, appliedRequires, disabledByConflict };
}

/**
 * Pure deterministic command assembler.
 * Returns { command, tokens, appliedRequires, disabledByConflict, plainSentence, activeDangers }.
 */
export function assembleCommand(builder, rawValues = {}) {
  const base = String(builder?.base || builder?.command || '').trim();
  const options = Array.isArray(builder?.options) ? builder.options : [];
  const args = Array.isArray(builder?.arguments) ? builder.arguments : [];

  const { values, appliedRequires, disabledByConflict } = resolveBuilderState(builder, rawValues);

  const tokens = [];
  if (base) {
    tokens.push({ text: base, kind: 'base', optionId: null });
  }

  // b) Boolean options in declaration order:
  //    single-letter short flags merge into ONE cluster (-r -n -i -> -rni);
  //    long-only boolean options follow as separate tokens.
  const shortBooleans = [];
  const longOnlyBooleans = [];
  const valuedOptions = [];
  const activeLabels = [];
  const activeDangers = [];

  for (const opt of options) {
    if (disabledByConflict[opt.id]) continue;
    const val = values[opt.id];
    if (!isValueActive(opt, val)) continue;

    if (opt.label) activeLabels.push(opt.label);
    if (opt.danger) {
      activeDangers.push({
        id: opt.id,
        label: opt.label || opt.flag || opt.long,
        danger: opt.danger,
      });
    }

    if (!opt.takesValue) {
      if (opt.flag && SINGLE_SHORT_FLAG_RE.test(opt.flag)) {
        shortBooleans.push(opt);
      } else if (opt.long) {
        longOnlyBooleans.push(opt);
      } else if (opt.flag) {
        longOnlyBooleans.push(opt);
      }
    } else {
      valuedOptions.push({ opt, val: String(val) });
    }
  }

  if (shortBooleans.length > 0) {
    const cluster = `-${shortBooleans.map((o) => o.flag.slice(1)).join('')}`;
    tokens.push({
      text: cluster,
      kind: 'flag',
      optionId: shortBooleans[0].id,
      optionIds: shortBooleans.map((o) => o.id),
    });
  }

  for (const opt of longOnlyBooleans) {
    tokens.push({
      text: opt.long || opt.flag,
      kind: 'flag',
      optionId: opt.id,
      optionIds: [opt.id],
    });
  }

  // c) Valued options in declaration order
  for (const { opt, val } of valuedOptions) {
    const quoted = quoteShellValue(val, 'auto');
    const joiner = opt.joiner === 'equals' ? 'equals' : 'space';
    if (joiner === 'equals') {
      const flagText = opt.long || opt.flag;
      tokens.push({
        text: `${flagText}=${quoted}`,
        kind: 'flag',
        optionId: opt.id,
        optionIds: [opt.id],
      });
    } else {
      const flagText = opt.flag || opt.long;
      tokens.push({
        text: flagText,
        kind: 'flag',
        optionId: opt.id,
        optionIds: [opt.id],
      });
      tokens.push({
        text: quoted,
        kind: 'value',
        optionId: opt.id,
        optionIds: [opt.id],
      });
    }
  }

  // d) Arguments sorted by position (empty optional arguments skipped)
  const sortedArgs = [...args].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  for (const arg of sortedArgs) {
    const raw = values[arg.id];
    const hasValue = raw !== undefined && raw !== null && String(raw) !== '';
    if (!hasValue) continue;
    const quoted = quoteShellValue(String(raw), arg.quote || 'auto');
    tokens.push({
      text: quoted,
      kind: 'argument',
      optionId: arg.id,
      optionIds: [arg.id],
    });
    if (arg.label) {
      activeLabels.push(`${arg.label}: ${String(raw)}`);
    }
  }

  const command = tokens.map((t) => t.text).join(' ');
  const baseSentence = builder?.base ? `Run ${builder.base}` : 'Run command';
  const plainSentence =
    activeLabels.length > 0 ? `${baseSentence} — ${activeLabels.join(', ')}.` : `${baseSentence}.`;

  return {
    command,
    tokens,
    values,
    appliedRequires,
    disabledByConflict,
    plainSentence,
    activeDangers,
  };
}

export function encodeBuilderHash(values = {}) {
  try {
    const clean = {};
    for (const [k, v] of Object.entries(values || {})) {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        clean[k] = v;
      }
    }
    const json = JSON.stringify(clean);
    if (typeof btoa === 'function') {
      return `#b=${encodeURIComponent(btoa(unescape(encodeURIComponent(json))))}`;
    }
    return `#b=${encodeURIComponent(Buffer.from(json, 'utf8').toString('base64'))}`;
  } catch {
    return '';
  }
}

export function decodeBuilderHash(hashStr, builder) {
  if (!hashStr || !String(hashStr).startsWith('#b=')) return null;
  try {
    const b64 = decodeURIComponent(String(hashStr).slice(3));
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(b64)))
        : Buffer.from(b64, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const allowedIds = new Set([
      ...(builder?.options || []).map((o) => o.id),
      ...(builder?.arguments || []).map((a) => a.id),
    ]);
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (allowedIds.has(k) && (typeof v === 'boolean' || typeof v === 'string')) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return null;
  }
}
