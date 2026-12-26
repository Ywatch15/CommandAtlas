/**
 * Pure deterministic Command Builder v2 assembler, validator & inverse parser.
 * Shared between build-time validation (03-validate.js) and client UI (/build/[slug]).
 * Supports style: 'posix' (default) | 'powershell' | 'cmd'.
 * No AI, no DOM, no network.
 */

const SHELL_UNSAFE_RE = /[\s'"$*?[\]();&|<>`!]/;
const PS_UNSAFE_RE = /[\s$`"'();|&{},@#]/;
const CMD_UNSAFE_RE = /[\s&|<>^()]/;
const SINGLE_SHORT_FLAG_RE = /^-[a-zA-Z0-9]$/;
const NUMBER_RE = /^-?\d+(?:\.\d+)?$/;

export function getBuilderStyle(builder) {
  const s = String(builder?.style || 'posix').toLowerCase();
  if (s === 'powershell' || s === 'cmd') return s;
  return 'posix';
}

/**
 * Quotes a POSIX shell value according to quoteMode ('auto' | 'always' | 'never').
 * Embedded single quotes are escaped as '\''.
 */
export function quoteShellValue(rawValue, quoteMode = 'auto') {
  const str = rawValue === undefined || rawValue === null ? '' : String(rawValue);
  if (quoteMode === 'never') return str;
  const needsQuotes = quoteMode === 'always' || str === '' || SHELL_UNSAFE_RE.test(str);
  if (!needsQuotes) return str;
  return `'${str.replace(/'/g, "'\\''")}'`;
}

/**
 * Quotes a PowerShell value with single quotes (doubling embedded single quotes)
 * when it contains whitespace or $ ` " ' ( ) ; | & { } , @ #.
 */
export function quotePowerShellValue(rawValue, quoteMode = 'auto') {
  const str = rawValue === undefined || rawValue === null ? '' : String(rawValue);
  if (quoteMode === 'never') return str;
  const needsQuotes = quoteMode === 'always' || str === '' || PS_UNSAFE_RE.test(str);
  if (!needsQuotes) return str;
  return `'${str.replace(/'/g, "''")}'`;
}

/**
 * Quotes a Windows cmd.exe value in double quotes when it contains
 * whitespace or & | < > ^ ( ). Rejects values containing an embedded double quote.
 */
export function quoteCmdValue(rawValue, quoteMode = 'auto') {
  const str = rawValue === undefined || rawValue === null ? '' : String(rawValue);
  if (str.includes('"')) {
    return {
      ok: false,
      value: str,
      error: 'cmd.exe values cannot contain double quotes (").',
    };
  }
  if (quoteMode === 'never') return { ok: true, value: str, error: null };
  const needsQuotes = quoteMode === 'always' || str === '' || CMD_UNSAFE_RE.test(str);
  if (!needsQuotes) return { ok: true, value: str, error: null };
  return { ok: true, value: `"${str}"`, error: null };
}

function isValueActive(opt, val) {
  if (val === undefined || val === null) return false;
  if (opt?.repeatable) {
    if (Array.isArray(val)) return val.some((v) => String(v).trim() !== '');
    return String(val).trim() !== '';
  }
  if (opt?.takesValue) {
    return String(val) !== '';
  }
  return Boolean(val);
}

function normalizeRepeatableList(val) {
  if (Array.isArray(val)) {
    return val.map((v) => String(v)).filter((v) => v !== '');
  }
  if (val === undefined || val === null || String(val) === '') return [];
  return [String(val)];
}

/**
 * Resolves `exclusiveGroup` (earlier active option wins), `requires`
 * (auto-selecting missing dependencies), and `conflictsWith` (disabling conflicts).
 */
export function resolveBuilderState(builder, rawValues = {}) {
  const options = Array.isArray(builder?.options) ? builder.options : [];
  const optMap = new Map(options.map((o) => [o.id, o]));
  const values = { ...(rawValues && typeof rawValues === 'object' ? rawValues : {}) };
  const appliedRequires = [];

  // Enforce exclusiveGroup: keep only the first active option in declaration order
  const activeGroupMember = new Map();
  for (const opt of options) {
    if (!opt.exclusiveGroup) continue;
    if (!isValueActive(opt, values[opt.id])) continue;
    if (activeGroupMember.has(opt.exclusiveGroup)) {
      values[opt.id] = opt.takesValue || opt.repeatable ? (opt.repeatable ? [] : '') : false;
    } else {
      activeGroupMember.set(opt.exclusiveGroup, opt.id);
    }
  }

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
          if (reqOpt.repeatable) {
            values[reqId] = [reqOpt.valuePlaceholder || 'value'];
          } else if (reqOpt.takesValue) {
            values[reqId] =
              Array.isArray(reqOpt.choices) && reqOpt.choices.length > 0
                ? String(reqOpt.choices[0])
                : reqOpt.valuePlaceholder || 'value';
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
      if (!optMap.has(conflictId)) continue;
      if (!disabledByConflict[conflictId]) {
        disabledByConflict[conflictId] =
          `Conflicts with ${opt.label || opt.flag || opt.long || opt.id}`;
      }
    }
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
 * Validates typed option values (choices, valueType: number).
 */
export function validateOptionValue(opt, rawVal) {
  if (!isValueActive(opt, rawVal)) return null;
  const list = opt.repeatable ? normalizeRepeatableList(rawVal) : [String(rawVal)];
  for (const item of list) {
    if (Array.isArray(opt.choices) && opt.choices.length > 0) {
      const allowed = opt.choices.map((c) => String(c));
      if (!allowed.includes(item)) {
        return `${opt.label || opt.id} must be one of: ${allowed.join(', ')}`;
      }
    }
    if (opt.valueType === 'number' && !NUMBER_RE.test(item.trim())) {
      return `${opt.label || opt.id} must be a number.`;
    }
  }
  return null;
}

/**
 * Pure deterministic command assembler supporting posix, powershell, and cmd.
 */
export function assembleCommand(builder, rawValues = {}) {
  const style = getBuilderStyle(builder);
  const base = String(builder?.base || builder?.command || '').trim();
  const options = Array.isArray(builder?.options) ? builder.options : [];
  const args = Array.isArray(builder?.arguments) ? builder.arguments : [];

  const { values, appliedRequires, disabledByConflict } = resolveBuilderState(builder, rawValues);

  const tokens = [];
  const errors = [];
  const activeLabels = [];
  const activeDangers = [];

  if (base) {
    tokens.push({ text: base, kind: 'base', optionId: null });
  }

  const pushQuotedValue = (rawVal, quoteMode, kind, id) => {
    if (style === 'powershell') {
      const q = quotePowerShellValue(rawVal, quoteMode);
      tokens.push({ text: q, kind, optionId: id, optionIds: [id] });
      return q;
    }
    if (style === 'cmd') {
      const res = quoteCmdValue(rawVal, quoteMode);
      if (!res.ok) errors.push(res.error);
      tokens.push({ text: res.value, kind, optionId: id, optionIds: [id] });
      return res.value;
    }
    const q = quoteShellValue(rawVal, quoteMode);
    tokens.push({ text: q, kind, optionId: id, optionIds: [id] });
    return q;
  };

  if (style === 'posix') {
    const shortBooleans = [];
    const longOnlyBooleans = [];
    const valuedOptions = [];

    for (const opt of options) {
      if (disabledByConflict[opt.id]) continue;
      const val = values[opt.id];
      if (!isValueActive(opt, val)) continue;

      const valErr = validateOptionValue(opt, val);
      if (valErr) errors.push(valErr);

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
        const list = opt.repeatable ? normalizeRepeatableList(val) : [String(val)];
        for (const item of list) valuedOptions.push({ opt, val: item });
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
  } else {
    // powershell & cmd: emit in declaration order, NO clustering
    for (const opt of options) {
      if (disabledByConflict[opt.id]) continue;
      const val = values[opt.id];
      if (!isValueActive(opt, val)) continue;

      const valErr = validateOptionValue(opt, val);
      if (valErr) errors.push(valErr);

      if (opt.label) activeLabels.push(opt.label);
      if (opt.danger) {
        activeDangers.push({
          id: opt.id,
          label: opt.label || opt.flag || opt.long,
          danger: opt.danger,
        });
      }

      const flagText = opt.flag || opt.long;
      if (!opt.takesValue) {
        tokens.push({ text: flagText, kind: 'flag', optionId: opt.id, optionIds: [opt.id] });
      } else {
        const list = opt.repeatable ? normalizeRepeatableList(val) : [String(val)];
        for (const item of list) {
          tokens.push({ text: flagText, kind: 'flag', optionId: opt.id, optionIds: [opt.id] });
          pushQuotedValue(item, 'auto', 'value', opt.id);
        }
      }
    }
  }

  // Arguments sorted by position
  const sortedArgs = [...args].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  for (const arg of sortedArgs) {
    const raw = values[arg.id];
    const list = arg.repeatable
      ? normalizeRepeatableList(raw)
      : raw !== undefined && raw !== null && String(raw) !== ''
        ? [String(raw)]
        : [];
    if (list.length === 0) continue;

    for (const item of list) {
      if (style === 'powershell' && arg.named) {
        tokens.push({
          text: arg.named,
          kind: 'flag',
          optionId: arg.id,
          optionIds: [arg.id],
        });
      }
      pushQuotedValue(item, arg.quote || 'auto', 'argument', arg.id);
      if (arg.label) activeLabels.push(`${arg.label}: ${item}`);
    }
  }

  const command = tokens
    .map((t) => t.text)
    .filter((t) => t !== '')
    .join(' ');
  const baseSentence = builder?.base ? `Run ${builder.base}` : 'Run command';
  const plainSentence =
    activeLabels.length > 0 ? `${baseSentence} — ${activeLabels.join(', ')}.` : `${baseSentence}.`;

  return {
    command,
    tokens,
    values,
    errors,
    appliedRequires,
    disabledByConflict,
    plainSentence,
    activeDangers,
    style,
  };
}

/**
 * Formats an assembled command across multiple lines for readability & copy.
 */
export function formatMultilineCommand(assembled) {
  const tokens = assembled?.tokens || [];
  if (tokens.length <= 2) return assembled?.command || '';
  const cont = assembled?.style === 'powershell' ? ' `' : assembled?.style === 'cmd' ? ' ^' : ' \\';
  const lines = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const next = tokens[i + 1];
    if (tok.kind === 'flag' && next && next.kind === 'value') {
      lines.push(`${tok.text} ${next.text}`);
      i += 1;
    } else {
      lines.push(tok.text);
    }
  }
  return lines.map((line, idx) => (idx === 0 ? line : `  ${line}`)).join(`${cont}\n`);
}

/**
 * Splits a shell command line into unquoted raw string tokens according to style.
 */
export function tokenizeCommandString(input, style = 'posix') {
  const str = String(input || '').trim();
  if (!str) return [];
  const tokens = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  let started = false;

  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];

    if (style === 'posix') {
      if (inSingle) {
        if (ch === "'") {
          inSingle = false;
        } else {
          cur += ch;
        }
        continue;
      }
      if (inDouble) {
        if (ch === '\\' && i + 1 < str.length) {
          cur += str[i + 1];
          i += 1;
        } else if (ch === '"') {
          inDouble = false;
        } else {
          cur += ch;
        }
        continue;
      }
      if (ch === '\\' && i + 1 < str.length) {
        cur += str[i + 1];
        i += 1;
        started = true;
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        started = true;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        started = true;
        continue;
      }
    } else if (style === 'powershell') {
      if (inSingle) {
        if (ch === "'" && str[i + 1] === "'") {
          cur += "'";
          i += 1;
        } else if (ch === "'") {
          inSingle = false;
        } else {
          cur += ch;
        }
        continue;
      }
      if (inDouble) {
        if (ch === '"' && str[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          inDouble = false;
        } else {
          cur += ch;
        }
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        started = true;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        started = true;
        continue;
      }
    } else {
      // cmd
      if (inDouble) {
        if (ch === '"') inDouble = false;
        else cur += ch;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        started = true;
        continue;
      }
    }

    if (/\s/.test(ch)) {
      if (started) {
        tokens.push(cur);
        cur = '';
        started = false;
      }
      continue;
    }
    cur += ch;
    started = true;
  }

  if (started) tokens.push(cur);
  return tokens;
}

/**
 * Inverse of assembleCommand: parses a command string back into { values, unmapped }
 * or returns null when the base command does not match.
 */
export function parseCommand(commandStr, builder) {
  if (!commandStr || !builder) return null;
  const style = getBuilderStyle(builder);
  const rawTokens = tokenizeCommandString(commandStr, style);
  const baseParts = tokenizeCommandString(builder.base || builder.command || '', style);
  if (rawTokens.length < baseParts.length) return null;

  for (let i = 0; i < baseParts.length; i += 1) {
    const a = style === 'posix' ? rawTokens[i] : rawTokens[i].toLowerCase();
    const b = style === 'posix' ? baseParts[i] : baseParts[i].toLowerCase();
    if (a !== b) return null;
  }

  const options = Array.isArray(builder.options) ? builder.options : [];
  const args = [...(Array.isArray(builder.arguments) ? builder.arguments : [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  );

  const byFlag = new Map();
  const byShortChar = new Map();
  const namedArgs = new Map();

  for (const opt of options) {
    if (opt.flag) {
      const key = style === 'posix' ? opt.flag : opt.flag.toLowerCase();
      byFlag.set(key, opt);
      if (style === 'posix' && SINGLE_SHORT_FLAG_RE.test(opt.flag)) {
        byShortChar.set(opt.flag.slice(1), opt);
      }
    }
    if (opt.long) {
      const key = style === 'posix' ? opt.long : opt.long.toLowerCase();
      byFlag.set(key, opt);
    }
  }
  for (const arg of args) {
    if (style === 'powershell' && arg.named) {
      namedArgs.set(arg.named.toLowerCase(), arg);
    }
  }

  const values = {};
  const unmapped = [];
  const positional = [];

  const setOptVal = (opt, val) => {
    if (opt.repeatable) {
      if (!Array.isArray(values[opt.id])) values[opt.id] = [];
      values[opt.id].push(val);
    } else if (opt.takesValue) {
      values[opt.id] = val;
    } else {
      values[opt.id] = true;
    }
  };

  let stopFlags = false;
  for (let i = baseParts.length; i < rawTokens.length; i += 1) {
    const tok = rawTokens[i];

    if (style === 'posix' && tok === '--' && !stopFlags) {
      stopFlags = true;
      continue;
    }

    if (!stopFlags) {
      // Named PowerShell argument
      if (style === 'powershell' && namedArgs.has(tok.toLowerCase())) {
        const arg = namedArgs.get(tok.toLowerCase());
        if (i + 1 < rawTokens.length) {
          const v = rawTokens[i + 1];
          if (arg.repeatable) {
            if (!Array.isArray(values[arg.id])) values[arg.id] = [];
            values[arg.id].push(v);
          } else {
            values[arg.id] = v;
          }
          i += 1;
          continue;
        }
        unmapped.push(tok);
        continue;
      }

      // --long=value
      const eqIdx = tok.indexOf('=');
      if (eqIdx > 0 && tok.startsWith('-')) {
        const flagPart = tok.slice(0, eqIdx);
        const valPart = tok.slice(eqIdx + 1);
        const key = style === 'posix' ? flagPart : flagPart.toLowerCase();
        const opt = byFlag.get(key);
        if (opt && opt.takesValue) {
          setOptVal(opt, valPart);
          continue;
        }
      }

      // Direct flag match (-r, --recursive, -Path, /s)
      const directKey = style === 'posix' ? tok : tok.toLowerCase();
      if (byFlag.has(directKey)) {
        const opt = byFlag.get(directKey);
        if (opt.takesValue) {
          if (i + 1 < rawTokens.length) {
            setOptVal(opt, rawTokens[i + 1]);
            i += 1;
          } else {
            unmapped.push(tok);
          }
        } else {
          setOptVal(opt, true);
        }
        continue;
      }

      // POSIX clustered single-letter boolean flags (-rni)
      if (style === 'posix' && tok.startsWith('-') && !tok.startsWith('--') && tok.length > 2) {
        const chars = tok.slice(1).split('');
        if (chars.every((ch) => byShortChar.has(ch) && !byShortChar.get(ch).takesValue)) {
          for (const ch of chars) setOptVal(byShortChar.get(ch), true);
          continue;
        }
      }

      // Unknown flag
      if (
        (style === 'posix' && tok.startsWith('-') && tok !== '-') ||
        (style === 'powershell' && tok.startsWith('-')) ||
        (style === 'cmd' && tok.startsWith('/') && tok.length >= 2)
      ) {
        unmapped.push(tok);
        continue;
      }
    }

    positional.push(tok);
  }

  // Assign positional arguments in order
  let posIdx = 0;
  for (let aIdx = 0; aIdx < args.length && posIdx < positional.length; aIdx += 1) {
    const arg = args[aIdx];
    if (style === 'powershell' && arg.named) continue;
    if (arg.repeatable) {
      values[arg.id] = positional.slice(posIdx);
      posIdx = positional.length;
    } else {
      values[arg.id] = positional[posIdx];
      posIdx += 1;
    }
  }
  while (posIdx < positional.length) {
    unmapped.push(positional[posIdx]);
    posIdx += 1;
  }

  return { values, unmapped };
}

export function encodeBuilderHash(values = {}) {
  try {
    const clean = {};
    for (const [k, v] of Object.entries(values || {})) {
      if (Array.isArray(v) && v.length > 0) clean[k] = v;
      else if (v !== undefined && v !== null && v !== '' && v !== false && !Array.isArray(v)) {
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
      if (
        allowedIds.has(k) &&
        (typeof v === 'boolean' || typeof v === 'string' || Array.isArray(v))
      ) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return null;
  }
}
