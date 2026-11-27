/**
 * Pure client-side shell one-liner tokenizer, pipeline splitter, command/flag resolver,
 * and destructive-option safety analyzer.
 */
import { MAX_EXPLAIN_INPUT_LENGTH, detectUnicodeSpoofing } from '@commandatlas/shared/security.js';

export const OPERATOR_META = {
  '|': {
    symbol: '|',
    label: 'PIPE',
    description: 'Routes stdout of this stage into stdin of the next command.',
  },
  '|&': {
    symbol: '|&',
    label: 'PIPE ALL',
    description: 'Routes both stdout and stderr into stdin of the next command.',
  },
  '&&': {
    symbol: '&&',
    label: 'AND',
    description: 'Runs the next command only if this command succeeds (exit code 0).',
  },
  '||': {
    symbol: '||',
    label: 'OR',
    description: 'Runs the next command only if this command fails (non-zero exit).',
  },
  ';': {
    symbol: ';',
    label: 'THEN',
    description: 'Runs the next command sequentially regardless of exit status.',
  },
};

export const EXAMPLE_ONELINERS = [
  {
    label: 'Log search pipeline',
    command: 'find . -name "*.log" | xargs grep -i "error"',
  },
  {
    label: 'Destructive cleanup',
    command: 'sudo rm -rf /var/log/old-cache && ls -la /var/log',
  },
  {
    label: 'Force kill process',
    command: 'ps aux | grep node && kill -9 4242',
  },
  {
    label: 'Git amend & force push',
    command: 'git commit --amend --no-edit && git push --force',
  },
];

const PRIVILEGED_PREFIXES = new Set(['sudo', 'doas']);
const WRAPPER_PREFIXES = new Set(['nohup', 'time', 'command', 'builtin', 'env']);

// Flags on wrapper commands that consume the next positional token as their value
const WRAPPER_VALUE_FLAGS = {
  sudo: new Set(['-u', '--user', '-g', '--group', '-C', '-p', '-r', '-t']),
  xargs: new Set([
    '-I',
    '-L',
    '-n',
    '-P',
    '-s',
    '-E',
    '-d',
    '-a',
    '--replace',
    '--max-args',
    '--max-procs',
    '--delimiter',
  ]),
};

/**
 * Extracts clean summary text from a command object without importing markdown/DOM libraries.
 * @param {object} cmd
 * @returns {string}
 */
function extractSummaryPlain(cmd) {
  if (!cmd) return '';
  if (cmd.summary) return cmd.summary;
  if (cmd.frontmatter?.summary) return cmd.frontmatter.summary;
  if (!cmd.body) return '';

  const normalized = cmd.body.slice(0, 65536).replace(/\r\n/g, '\n');
  const match = normalized.match(/##\s+What is it\?\s*\n+([\s\S]*?)(?:\n##\s+|$)/i);
  const section = match ? match[1] : normalized;
  const firstPara = section
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('#') && !p.startsWith('```'));

  if (!firstPara) return '';
  return firstPara
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n/g, ' ')
    .trim();
}

/**
 * Splits a markdown table row on unescaped pipe characters.
 * @param {string} line
 * @returns {string[]}
 */
function splitMarkdownTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let current = '';
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (trimmed[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses the `## Flags` markdown table from a command body.
 * @param {string} body
 * @returns {Array<{ flags: string[], rawFlag: string, description: string, example: string, takesValue: boolean }>}
 */
export function parseFlagsFromBody(body) {
  if (!body || typeof body !== 'string') return [];
  const normalized = body.slice(0, 65536).replace(/\r\n/g, '\n');
  const match = normalized.match(/##\s+Flags\s*\n([\s\S]*?)(?:\n##\s+|$)/i);
  if (!match) return [];

  const lines = match[1].split('\n');
  const entries = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;

    const cells = splitMarkdownTableRow(trimmed);
    if (cells.length < 2) continue;

    const col0 = cells[0].replace(/`/g, '').trim();
    const col1 = (cells[1] || '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .trim();
    const col2 = (cells[2] || '').replace(/`/g, '').trim();

    // Skip table header and separator rows
    if (/^[-:\s]+$/.test(col0)) continue;
    if (/^(flag|flag\s*\/\s*expression|jobspec|option)$/i.test(col0)) continue;

    const takesValue = /<[^>]+>|"[^"]+"|\[[^\]]+\]/.test(col0);
    const variants = col0
      .split(/\s*,\s*|\s+\/\s+/)
      .map((part) =>
        part
          .replace(/\s+<[^>]+>/g, '')
          .replace(/\s+"[^"]+"/g, '')
          .replace(/\s+\[[^\]]+\]/g, '')
          .replace(/=<[^>]+>/g, '')
          .trim()
      )
      .filter(Boolean);

    if (variants.length > 0) {
      entries.push({
        flags: variants,
        rawFlag: col0,
        description: col1,
        example: col2,
        takesValue,
      });
    }
  }

  return entries;
}

/**
 * Converts a full command document into a lean deconstructor entry.
 * @param {object} cmd
 * @returns {object}
 */
export function toLeanCommandEntry(cmd) {
  const fm = cmd.frontmatter || {};
  const aliases = Array.isArray(cmd.aliases)
    ? cmd.aliases
    : Array.isArray(fm.aliases)
      ? fm.aliases
      : [];

  return {
    slug: cmd.slug,
    name: cmd.name || fm.name || cmd.slug,
    aliases,
    category: cmd.category || fm.category || null,
    difficulty: cmd.difficulty || fm.difficulty || null,
    summary: extractSummaryPlain(cmd),
    flags: Array.isArray(cmd.flags) ? cmd.flags : parseFlagsFromBody(cmd.body || ''),
  };
}

/**
 * Builds a fast lookup structure from command records (lean or full).
 * @param {Array<object>} commands
 * @returns {{ byKey: Map<string, object>, maxWords: number }}
 */
export function buildCommandLookup(commands = []) {
  const byKey = new Map();
  let maxWords = 1;

  for (const rawCmd of commands) {
    if (!rawCmd || !rawCmd.slug) continue;
    const entry = toLeanCommandEntry(rawCmd);

    const registerKey = (key) => {
      if (!key || typeof key !== 'string') return;
      const norm = key.trim().toLowerCase();
      if (!norm) return;
      if (!byKey.has(norm)) {
        byKey.set(norm, entry);
      }
      const words = norm.split(/\s+/).length;
      if (words > maxWords) maxWords = words;
    };

    registerKey(entry.name);
    registerKey(entry.slug);
    for (const alias of entry.aliases) {
      registerKey(alias);
    }
  }

  return { byKey, maxWords };
}

/**
 * Quote-aware shell lexer that preserves quoted strings, handles backslash escapes,
 * and records syntax diagnostics (unclosed quotes, trailing line-continuation backslash).
 * @param {string} input
 * @returns {{ tokens: Array<{ type: 'word' | 'operator' | 'redirect', value: string, raw: string, quote: 'single' | 'double' | null }>, parseErrors: Array<{ code: string, level: 'error' | 'warning', message: string }> }}
 */
export function tokenizeWithDiagnostics(input) {
  if (!input || typeof input !== 'string' || !input.trim()) {
    return { tokens: [], parseErrors: [] };
  }
  if (input.length > MAX_EXPLAIN_INPUT_LENGTH) {
    return {
      tokens: [],
      parseErrors: [
        {
          code: 'INPUT_TOO_LONG',
          level: 'error',
          message: `Command input exceeds the maximum allowed length (${MAX_EXPLAIN_INPUT_LENGTH} characters).`,
        },
      ],
    };
  }

  const tokens = [];
  const parseErrors = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    // Skip whitespace
    if (/\s/.test(input[i])) {
      i += 1;
      continue;
    }

    // Multi-character operators & redirections
    const twoChar = input.slice(i, i + 2);
    const threeChar = input.slice(i, i + 3);
    const fourChar = input.slice(i, i + 4);

    if (fourChar === '2>&1' || fourChar === '1>&2') {
      tokens.push({ type: 'redirect', value: fourChar, raw: fourChar, quote: null });
      i += 4;
      continue;
    }

    if (threeChar === '<<<') {
      tokens.push({ type: 'redirect', value: threeChar, raw: threeChar, quote: null });
      i += 3;
      continue;
    }

    if (twoChar === '&&' || twoChar === '||' || twoChar === '|&') {
      tokens.push({ type: 'operator', value: twoChar, raw: twoChar, quote: null });
      i += 2;
      continue;
    }

    if (
      twoChar === '>>' ||
      twoChar === '<<' ||
      twoChar === '2>' ||
      twoChar === '1>' ||
      twoChar === '&>'
    ) {
      tokens.push({ type: 'redirect', value: twoChar, raw: twoChar, quote: null });
      i += 2;
      continue;
    }

    const ch = input[i];
    if (ch === '|' || ch === ';') {
      tokens.push({ type: 'operator', value: ch, raw: ch, quote: null });
      i += 1;
      continue;
    }

    if (ch === '>' || ch === '<') {
      tokens.push({ type: 'redirect', value: ch, raw: ch, quote: null });
      i += 1;
      continue;
    }

    // Parse word token (supports mixed quotes and escapes)
    let value = '';
    let raw = '';
    let quote = null;

    while (i < len) {
      const c = input[i];
      if (/\s/.test(c)) break;
      if (c === '|' || c === ';' || c === '>' || c === '<') break;
      if (
        (c === '&' && input[i + 1] === '&') ||
        ((c === '2' || c === '1') && input[i + 1] === '>')
      ) {
        if (raw === '') {
          // Handled at outer loop
          break;
        }
        if (c === '&') break;
      }

      if (c === "'") {
        quote = quote || 'single';
        raw += c;
        i += 1;
        while (i < len && input[i] !== "'") {
          value += input[i];
          raw += input[i];
          i += 1;
        }
        if (i < len && input[i] === "'") {
          raw += "'";
          i += 1;
        } else {
          parseErrors.push({
            code: 'UNCLOSED_QUOTE',
            level: 'error',
            message: "Syntax error: unclosed single (') quote.",
          });
        }
        continue;
      }

      if (c === '"') {
        quote = quote || 'double';
        raw += c;
        i += 1;
        while (i < len && input[i] !== '"') {
          if (input[i] === '\\' && i + 1 < len && ['"', '\\', '$', '`'].includes(input[i + 1])) {
            raw += input[i] + input[i + 1];
            value += input[i + 1];
            i += 2;
          } else {
            value += input[i];
            raw += input[i];
            i += 1;
          }
        }
        if (i < len && input[i] === '"') {
          raw += '"';
          i += 1;
        } else {
          parseErrors.push({
            code: 'UNCLOSED_QUOTE',
            level: 'error',
            message: 'Syntax error: unclosed double (") quote.',
          });
        }
        continue;
      }

      if (c === '\\') {
        if (i + 1 < len) {
          raw += c + input[i + 1];
          value += input[i + 1];
          i += 2;
        } else {
          raw += c;
          i += 1;
          parseErrors.push({
            code: 'TRAILING_BACKSLASH',
            level: 'warning',
            message: 'Dangling syntax: trailing line-continuation backslash (\\) at end of input.',
          });
        }
        continue;
      }

      value += c;
      raw += c;
      i += 1;
    }

    if (raw) {
      tokens.push({ type: 'word', value, raw, quote });
    }
  }

  return { tokens, parseErrors };
}

/**
 * Quote-aware shell lexer returning the parsed token stream.
 * @param {string} input
 * @returns {Array<{ type: 'word' | 'operator' | 'redirect', value: string, raw: string, quote: 'single' | 'double' | null }>}
 */
export function tokenizeShellCommand(input) {
  return tokenizeWithDiagnostics(input).tokens;
}

/**
 * Inspects a token stream for operator-only, leading/trailing, consecutive operators, or dangling redirects.
 * @param {Array<object>} tokens
 * @returns {Array<{ code: string, level: 'error' | 'warning', message: string }>}
 */
function collectPipelineDiagnostics(tokens) {
  if (!tokens || tokens.length === 0) return [];
  const diagnostics = [];

  if (tokens.every((t) => t.type === 'operator')) {
    diagnostics.push({
      code: 'OPERATOR_ONLY',
      level: 'error',
      message: 'Syntax error: input contains only shell operators without any command.',
    });
    return diagnostics;
  }

  if (tokens[0].type === 'operator') {
    diagnostics.push({
      code: 'LEADING_OPERATOR',
      level: 'error',
      message: `Syntax error: unexpected leading operator '${tokens[0].value}' with no preceding command.`,
    });
  }

  const lastTok = tokens[tokens.length - 1];
  if (lastTok.type === 'operator') {
    diagnostics.push({
      code: 'TRAILING_OPERATOR',
      level: 'warning',
      message: `Dangling syntax: trailing operator '${lastTok.value}' expects another command after it.`,
    });
  }

  for (let k = 0; k < tokens.length - 1; k += 1) {
    if (tokens[k].type === 'operator' && tokens[k + 1].type === 'operator') {
      diagnostics.push({
        code: 'CONSECUTIVE_OPERATOR',
        level: 'error',
        message: `Syntax error: unexpected consecutive operators '${tokens[k].value} ${tokens[k + 1].value}'.`,
      });
    }
  }

  for (let k = 0; k < tokens.length; k += 1) {
    const tok = tokens[k];
    if (tok.type === 'redirect' && tok.value !== '2>&1' && tok.value !== '1>&2') {
      const next = tokens[k + 1];
      if (!next || next.type !== 'word') {
        diagnostics.push({
          code: 'DANGLING_REDIRECT',
          level: 'error',
          message: `Syntax error: redirection '${tok.value}' is missing a target file.`,
        });
      }
    }
  }

  return diagnostics;
}

/**
 * Splits tokens into pipeline/chain stages separated by operators.
 * @param {Array<object>} tokens
 * @returns {Array<{ tokens: Array<object>, operatorAfter: object | null }>}
 */
export function splitPipeline(tokens) {
  if (!tokens || tokens.length === 0) return [];

  const stages = [];
  let current = [];

  for (const tok of tokens) {
    if (tok.type === 'operator') {
      if (current.length > 0) {
        stages.push({
          tokens: current,
          operatorAfter: OPERATOR_META[tok.value] || {
            symbol: tok.value,
            label: 'OP',
            description: `Shell operator ${tok.value}`,
          },
        });
        current = [];
      }
    } else {
      current.push(tok);
    }
  }

  if (current.length > 0) {
    stages.push({
      tokens: current,
      operatorAfter: null,
    });
  }

  return stages;
}

/**
 * Finds the longest matching command from a list of word tokens starting at startIdx.
 * @param {Array<object>} tokens
 * @param {number} startIdx
 * @param {{ byKey: Map<string, object>, maxWords: number }} lookup
 * @returns {{ matched: boolean, entry: object | null, consumedCount: number }}
 */
function matchCommandAt(tokens, startIdx, lookup) {
  if (!lookup || startIdx >= tokens.length) {
    return { matched: false, entry: null, consumedCount: 0 };
  }

  const maxSpan = Math.min(lookup.maxWords || 1, tokens.length - startIdx);
  for (let span = maxSpan; span >= 1; span -= 1) {
    const slice = tokens.slice(startIdx, startIdx + span);
    if (slice.some((t) => t.type !== 'word' || t.value.startsWith('-'))) {
      continue;
    }
    const candidate = slice.map((t) => t.value.toLowerCase()).join(' ');
    if (lookup.byKey.has(candidate)) {
      return {
        matched: true,
        entry: lookup.byKey.get(candidate),
        consumedCount: span,
      };
    }
  }

  return { matched: false, entry: null, consumedCount: 0 };
}

/**
 * Builds a fast map from flag string -> flag metadata for a command entry.
 * @param {object | null} cmdEntry
 * @returns {Map<string, object>}
 */
function buildFlagMap(cmdEntry) {
  const map = new Map();
  if (!cmdEntry || !Array.isArray(cmdEntry.flags)) return map;
  for (const flagRow of cmdEntry.flags) {
    for (const variant of flagRow.flags || []) {
      if (!map.has(variant)) {
        map.set(variant, flagRow);
      }
    }
  }
  return map;
}

/**
 * Resolves a flag token against a command's flag table, supporting --flag=val,
 * combined short flags (-rf -> -r, -f), and signal shorthands (-9 -> -<signal>).
 * @param {string} flagValue
 * @param {object | null} cmdEntry
 * @param {Map<string, object>} flagMap
 * @returns {Array<{ flag: string, description: string | null, isRecognized: boolean, takesValue: boolean, inlineArg: string | null }>}
 */
function resolveFlagToken(flagValue, cmdEntry, flagMap) {
  // Handle --flag=value syntax
  const eqIdx = flagValue.indexOf('=');
  const flagPart = eqIdx > 1 ? flagValue.slice(0, eqIdx) : flagValue;
  const inlineArg = eqIdx > 1 ? flagValue.slice(eqIdx + 1) : null;

  if (flagMap.has(flagPart)) {
    const row = flagMap.get(flagPart);
    return [
      {
        flag: flagPart,
        description: row.description,
        isRecognized: true,
        takesValue: Boolean(row.takesValue),
        inlineArg,
      },
    ];
  }

  // Case-insensitive long flag fallback or exact short flag match
  const lowerPart = flagPart.toLowerCase();
  for (const [k, row] of flagMap.entries()) {
    if (k.toLowerCase() === lowerPart) {
      return [
        {
          flag: flagPart,
          description: row.description,
          isRecognized: true,
          takesValue: Boolean(row.takesValue),
          inlineArg,
        },
      ];
    }
  }

  // Shorthand numeric/named signal for kill / pkill / killall (e.g. -9, -HUP)
  if (
    cmdEntry &&
    ['kill', 'pkill', 'killall'].includes(cmdEntry.slug) &&
    flagMap.has('-<signal>')
  ) {
    const row = flagMap.get('-<signal>');
    const sigVal = flagPart.slice(1);
    return [
      {
        flag: flagPart,
        description: `${row.description} (Signal: ${sigVal})`,
        isRecognized: true,
        takesValue: false,
        inlineArg: null,
      },
    ];
  }

  // Bundled short flags like -rf, -it, -la
  if (/^-[A-Za-z0-9]{2,}$/.test(flagPart)) {
    const chars = flagPart.slice(1).split('');
    const resolved = chars.map((ch) => {
      const shortFlag = `-${ch}`;
      if (flagMap.has(shortFlag)) {
        const row = flagMap.get(shortFlag);
        return {
          flag: shortFlag,
          description: row.description,
          isRecognized: true,
          takesValue: Boolean(row.takesValue),
          inlineArg: null,
        };
      }
      return {
        flag: shortFlag,
        description: null,
        isRecognized: false,
        takesValue: false,
        inlineArg: null,
      };
    });
    // Only return split flags if at least one short flag matched (avoids breaking single-dash long flags like -name)
    if (resolved.some((r) => r.isRecognized)) {
      return resolved;
    }
  }

  return [
    {
      flag: flagPart,
      description: null,
      isRecognized: false,
      takesValue: false,
      inlineArg,
    },
  ];
}

/**
 * Determines severity ('danger' | 'warning' | null) for individual flags and the whole stage.
 * @param {object} stageContext
 * @returns {{ severity: 'danger' | 'warning' | 'safe', warnings: Array<{ level: 'danger' | 'warning', message: string }> }}
 */
function evaluateStageRisk({ baseName, slug, prefixTokens, analyzedTokens }) {
  const warnings = [];
  let maxLevel = 'safe';

  const upgrade = (level, message) => {
    if (level === 'danger') maxLevel = 'danger';
    else if (level === 'warning' && maxLevel === 'safe') maxLevel = 'warning';
    if (!warnings.some((w) => w.message === message)) {
      warnings.push({ level, message });
    }
  };

  if (prefixTokens.some((p) => p.kind === 'sudo')) {
    upgrade('warning', 'Runs with elevated superuser (root) privileges via sudo.');
  }

  const allFlagNames = new Set();
  for (const tok of analyzedTokens) {
    if (tok.kind === 'flag') {
      for (const rf of tok.resolvedFlags) {
        if (!['false', '0', 'no'].includes((rf.inlineArg || '').toLowerCase())) {
          allFlagNames.add(rf.flag);
        }
      }
    }
  }

  const rawValues = analyzedTokens.map((t) => t.raw);
  const cmdKey = (slug || baseName || '').toLowerCase();

  // Destructive rm checks
  if (cmdKey === 'rm') {
    const hasForce = allFlagNames.has('-f') || allFlagNames.has('--force');
    const hasRecursive =
      allFlagNames.has('-r') || allFlagNames.has('-R') || allFlagNames.has('--recursive');
    const hasNoPreserveRoot = allFlagNames.has('--no-preserve-root');
    const targetsRoot = rawValues.some((v) => v === '/' || v === '/*');

    if ((hasForce && hasRecursive) || hasNoPreserveRoot || targetsRoot) {
      upgrade(
        'danger',
        'Recursive forced deletion (rm -rf) permanently erases files without confirmation.'
      );
    } else if (hasForce) {
      upgrade('warning', 'Forced file removal bypasses confirmation prompts.');
    } else {
      upgrade('warning', 'Deletes files from the filesystem.');
    }
  }

  // Force kill checks
  if (['kill', 'pkill', 'killall'].includes(cmdKey)) {
    const isSigKill =
      allFlagNames.has('-9') ||
      allFlagNames.has('-KILL') ||
      allFlagNames.has('-SIGKILL') ||
      rawValues.some((v) => /^(9|KILL|SIGKILL)$/i.test(v));
    if (isSigKill) {
      upgrade(
        'danger',
        'Sends SIGKILL (-9): terminates processes immediately without cleanup or saving state.'
      );
    }
  }

  // Raw disk / filesystem formatting
  if (
    cmdKey === 'dd' ||
    cmdKey.startsWith('mkfs') ||
    ['wipefs', 'shred', 'fdisk', 'parted'].includes(cmdKey)
  ) {
    upgrade(
      'danger',
      `Low-level disk/data operation (${cmdKey}) can overwrite partitions or destroy data irreversibly.`
    );
  }

  // Git destructive subcommands/flags
  if (cmdKey.startsWith('git')) {
    const hasForce = allFlagNames.has('-f') || allFlagNames.has('--force');
    const hasHard = allFlagNames.has('--hard');
    if (cmdKey === 'git-reset' && hasHard) {
      upgrade(
        'danger',
        'git reset --hard discards uncommitted working-tree and staged changes permanently.'
      );
    } else if (cmdKey === 'git-push' && hasForce) {
      upgrade('warning', 'Force-pushing rewrites remote commit history for collaborators.');
    } else if (hasForce) {
      upgrade('warning', 'Uses --force flag which may override safety checks.');
    }
  }

  // Docker destructive flags
  if (cmdKey.startsWith('docker')) {
    const hasForce = allFlagNames.has('-f') || allFlagNames.has('--force');
    if (rawValues.includes('prune') || hasForce) {
      upgrade('warning', 'Removes or force-stops containers/images without confirmation.');
    }
  }

  // Permission changes
  if (cmdKey === 'chmod' || cmdKey === 'chown') {
    const isOpenPerms = rawValues.some((v) => v === '777' || v === '0777' || v === '000');
    if (isOpenPerms) {
      upgrade('danger', 'Grants world-writable (777) or zero (000) permissions — security risk.');
    } else {
      upgrade('warning', `Modifies file ${cmdKey === 'chmod' ? 'permissions' : 'ownership'}.`);
    }
  }

  // Generic force flags on any other command
  if (
    cmdKey !== 'rm' &&
    !cmdKey.startsWith('git') &&
    (allFlagNames.has('--force') ||
      allFlagNames.has('--delete') ||
      allFlagNames.has('--no-preserve-root'))
  ) {
    upgrade('warning', 'Contains --force or --delete option that bypasses safety prompts.');
  }

  // Output redirection checks
  const hasTruncateRedirect = analyzedTokens.some(
    (t) => t.kind === 'redirect' && (t.raw === '>' || t.raw === '&>')
  );
  if (hasTruncateRedirect) {
    upgrade('warning', 'Output redirect (>) overwrites the target file if it already exists.');
  }

  // Tag individual tokens with severity
  for (const tok of analyzedTokens) {
    if (tok.kind === 'flag') {
      const flagNames = tok.resolvedFlags.map((r) => r.flag);
      const isDangerFlag =
        (cmdKey === 'rm' &&
          flagNames.some((f) =>
            ['-f', '--force', '-r', '-R', '--recursive', '--no-preserve-root'].includes(f)
          )) ||
        (['kill', 'pkill', 'killall'].includes(cmdKey) &&
          flagNames.some((f) => ['-9', '-KILL', '-SIGKILL'].includes(f))) ||
        (cmdKey === 'git-reset' && flagNames.includes('--hard'));

      const isWarnFlag =
        !isDangerFlag &&
        flagNames.some((f) =>
          ['-f', '--force', '--hard', '--delete', '--prune', '--no-verify'].includes(f)
        );

      if (isDangerFlag) {
        tok.severity = 'danger';
        tok.resolvedFlags.forEach((r) => {
          if (
            [
              '-f',
              '--force',
              '-r',
              '-R',
              '--recursive',
              '--no-preserve-root',
              '-9',
              '-KILL',
              '-SIGKILL',
              '--hard',
            ].includes(r.flag)
          ) {
            r.severity = 'danger';
          }
        });
      } else if (isWarnFlag) {
        tok.severity = 'warning';
        tok.resolvedFlags.forEach((r) => {
          if (['-f', '--force', '--hard', '--delete', '--prune', '--no-verify'].includes(r.flag)) {
            r.severity = 'warning';
          }
        });
      }
    } else if (tok.kind === 'redirect' && (tok.raw === '>' || tok.raw === '&>')) {
      tok.severity = 'warning';
    }
  }

  return { severity: maxLevel, warnings };
}

/**
 * Deconstructs a shell one-liner into pipeline stages, resolved commands, flags, arguments, and risk warnings.
 * @param {string} input
 * @param {{ byKey: Map<string, object>, maxWords: number }} lookup
 * @returns {object}
 */
export function deconstructOneLiner(input, lookup) {
  if (!input || typeof input !== 'string' || !input.trim()) {
    return {
      raw: typeof input === 'string' ? input : '',
      hasInput: false,
      parseStatus: 'empty',
      parseErrors: [],
      overallSeverity: 'safe',
      stages: [],
    };
  }

  if (input.length > MAX_EXPLAIN_INPUT_LENGTH) {
    return {
      raw: input.slice(0, MAX_EXPLAIN_INPUT_LENGTH),
      hasInput: true,
      parseStatus: 'error',
      parseErrors: [
        {
          code: 'INPUT_TOO_LONG',
          level: 'error',
          message: `Command input exceeds the maximum allowed length (${MAX_EXPLAIN_INPUT_LENGTH} characters).`,
        },
      ],
      overallSeverity: 'warning',
      stages: [],
    };
  }

  const spoofingReport = detectUnicodeSpoofing(input);
  const { tokens: rawTokens, parseErrors: lexerErrors } = tokenizeWithDiagnostics(input);
  const pipelineErrors = collectPipelineDiagnostics(rawTokens);
  const parseErrors = [...lexerErrors, ...pipelineErrors];
  if (spoofingReport.hasSpoofing) {
    const codePoints = [...new Set(spoofingReport.findings.map((f) => f.codePoint))].join(', ');
    parseErrors.push({
      code: spoofingReport.hasBidi ? 'UNICODE_BIDI_SPOOFING' : 'UNICODE_INVISIBLE_CHARS',
      level: 'error',
      message: `Hidden Unicode/Bidi formatting characters detected (${codePoints}). The rendered text may disguise dangerous commands or arguments.`,
    });
  }
  const rawStages = splitPipeline(rawTokens);

  const stages = rawStages.map((rawStage, stageIndex) => {
    const tokens = rawStage.tokens;
    let cursor = 0;
    const prefixTokens = [];

    // Consume leading env assignments (FOO=bar, FOO="bar") and wrappers (sudo, nohup, time...)
    while (cursor < tokens.length) {
      const tok = tokens[cursor];
      if (tok.type !== 'word') break;

      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(tok.value) && !/^['"]/.test(tok.raw)) {
        prefixTokens.push({
          text: tok.raw,
          kind: 'env',
          note: `Sets inline environment variable ${tok.value.split('=')[0]} for this command.`,
        });
        cursor += 1;
        continue;
      }

      const lower = tok.value.toLowerCase();
      if (PRIVILEGED_PREFIXES.has(lower) || WRAPPER_PREFIXES.has(lower)) {
        const isSudo = PRIVILEGED_PREFIXES.has(lower);
        prefixTokens.push({
          text: tok.raw,
          kind: isSudo ? 'sudo' : 'wrapper',
          note: isSudo
            ? 'Executes the following command with elevated superuser privileges.'
            : `Shell prefix modifier (${tok.value}).`,
        });
        cursor += 1;

        // Consume wrapper flags (e.g. sudo -u root)
        const valueFlags = WRAPPER_VALUE_FLAGS[lower];
        while (
          cursor < tokens.length &&
          tokens[cursor].type === 'word' &&
          tokens[cursor].value.startsWith('-')
        ) {
          const wf = tokens[cursor];
          prefixTokens.push({
            text: wf.raw,
            kind: isSudo ? 'sudo' : 'wrapper',
            note: `Option passed to ${tok.value}.`,
          });
          cursor += 1;
          if (valueFlags && valueFlags.has(wf.value) && cursor < tokens.length) {
            prefixTokens.push({
              text: tokens[cursor].raw,
              kind: isSudo ? 'sudo' : 'wrapper',
              note: `Value for ${tok.value} ${wf.raw}.`,
            });
            cursor += 1;
          }
        }
        continue;
      }

      break;
    }

    // Match base command
    const cmdMatch = matchCommandAt(tokens, cursor, lookup);
    let baseEntry = null;
    let displayCmdTokens = [];
    let baseName = '';

    if (cmdMatch.matched) {
      baseEntry = cmdMatch.entry;
      displayCmdTokens = tokens.slice(cursor, cursor + cmdMatch.consumedCount).map((t) => t.raw);
      baseName = displayCmdTokens.join(' ');
      cursor += cmdMatch.consumedCount;
    } else if (cursor < tokens.length && tokens[cursor].type === 'word') {
      displayCmdTokens = [tokens[cursor].raw];
      baseName = tokens[cursor].value;
      cursor += 1;
    }

    // Analyze remaining tokens (with support for xargs delegating to a secondary command)
    const analyzedTokens = [];
    let activeEntry = baseEntry;
    let activeFlagMap = buildFlagMap(activeEntry);
    let delegatedCommand = null;
    let expectingFlagValueFor = null;
    let expectingRedirectTargetFor = null;
    const isXargsBase = baseEntry?.slug === 'xargs';
    let hasSeenDelegatedCmd = false;

    for (let idx = cursor; idx < tokens.length; idx += 1) {
      const tok = tokens[idx];

      if (tok.type === 'redirect') {
        expectingFlagValueFor = null;
        expectingRedirectTargetFor =
          tok.value === '2>&1' || tok.value === '1>&2' ? null : tok.value;

        const redirectNote =
          tok.value === '>'
            ? 'Redirects stdout to a file, overwriting existing contents.'
            : tok.value === '>>'
              ? 'Redirects stdout to a file, appending to existing contents.'
              : tok.value === '<'
                ? 'Reads stdin from the specified file.'
                : tok.value === '2>&1'
                  ? 'Merges stderr into stdout.'
                  : tok.value === '1>&2'
                    ? 'Redirects stdout into stderr.'
                    : `Shell redirection (${tok.value}).`;

        analyzedTokens.push({
          raw: tok.raw,
          kind: 'redirect',
          severity: null,
          resolvedFlags: [],
          note: redirectNote,
        });
        continue;
      }

      if (expectingRedirectTargetFor) {
        analyzedTokens.push({
          raw: tok.raw,
          kind: 'argument',
          severity: null,
          resolvedFlags: [],
          note: `Target for ${expectingRedirectTargetFor} redirection.`,
        });
        expectingRedirectTargetFor = null;
        continue;
      }

      // Check if previous flag expected a value argument
      if (expectingFlagValueFor && !tok.value.startsWith('-')) {
        analyzedTokens.push({
          raw: tok.raw,
          kind: 'argument',
          severity: null,
          resolvedFlags: [],
          note: `Value passed to ${expectingFlagValueFor}.`,
        });
        expectingFlagValueFor = null;
        continue;
      }

      // If base is xargs and we hit the first non-flag word token, resolve delegated command
      if (
        isXargsBase &&
        !hasSeenDelegatedCmd &&
        tok.type === 'word' &&
        !tok.value.startsWith('-')
      ) {
        const subMatch = matchCommandAt(tokens, idx, lookup);
        if (subMatch.matched) {
          hasSeenDelegatedCmd = true;
          delegatedCommand = {
            slug: subMatch.entry.slug,
            name: subMatch.entry.name,
            category: subMatch.entry.category,
            summary: subMatch.entry.summary,
          };
          activeEntry = subMatch.entry;
          activeFlagMap = buildFlagMap(activeEntry);
          const subRaw = tokens
            .slice(idx, idx + subMatch.consumedCount)
            .map((t) => t.raw)
            .join(' ');
          analyzedTokens.push({
            raw: subRaw,
            kind: 'command',
            severity: null,
            resolvedFlags: [],
            note: `Delegated command executed by xargs: ${subMatch.entry.summary || subMatch.entry.name}`,
          });
          idx += subMatch.consumedCount - 1;
          continue;
        }
      }

      if (tok.value.startsWith('-') && tok.value.length > 1 && !tok.quote) {
        const resolvedFlags = resolveFlagToken(tok.value, activeEntry, activeFlagMap);
        const lastFlag = resolvedFlags[resolvedFlags.length - 1];
        if (lastFlag?.takesValue && !lastFlag.inlineArg) {
          expectingFlagValueFor = lastFlag.flag;
        } else {
          expectingFlagValueFor = null;
        }

        analyzedTokens.push({
          raw: tok.raw,
          kind: 'flag',
          severity: null,
          resolvedFlags,
          note: resolvedFlags.every((r) => !r.isRecognized)
            ? activeEntry
              ? `Unrecognized flag for ${activeEntry.name}`
              : 'Unrecognized flag (command not in local atlas)'
            : '',
        });
        continue;
      }

      expectingFlagValueFor = null;
      analyzedTokens.push({
        raw: tok.raw,
        kind: 'argument',
        severity: null,
        resolvedFlags: [],
        note: tok.quote
          ? `Quoted string literal (${tok.quote} quotes).`
          : 'Positional argument or target path.',
      });
    }

    const { severity, warnings } = evaluateStageRisk({
      baseName,
      slug: delegatedCommand?.slug || baseEntry?.slug,
      prefixTokens,
      analyzedTokens,
    });

    const stageRawText = tokens.map((t) => t.raw).join(' ');

    return {
      index: stageIndex,
      rawText: stageRawText,
      prefixTokens,
      command: {
        matched: Boolean(baseEntry),
        slug: baseEntry?.slug || null,
        name: baseEntry?.name || baseName || '(empty)',
        displayTokens: displayCmdTokens,
        category: baseEntry?.category || null,
        difficulty: baseEntry?.difficulty || null,
        summary: baseEntry?.summary || null,
      },
      delegatedCommand,
      tokens: analyzedTokens,
      severity,
      warnings,
      operatorAfter: rawStage.operatorAfter,
    };
  });

  // Cross-stage pipeline risk check: curl/wget piped directly into sh/bash
  for (let i = 0; i < stages.length - 1; i += 1) {
    const curr = stages[i];
    const next = stages[i + 1];
    if (
      curr.operatorAfter?.symbol?.startsWith('|') &&
      ['curl', 'wget'].includes(curr.command.slug) &&
      ['sh', 'bash', 'zsh'].includes(next.command.slug || next.command.name)
    ) {
      next.severity = 'danger';
      next.warnings.push({
        level: 'danger',
        message:
          'Pipes remote downloaded content directly into a shell interpreter (curl | sh). Inspect scripts before executing.',
      });
    }
  }

  let overallSeverity = 'safe';
  for (const s of stages) {
    if (s.severity === 'danger') {
      overallSeverity = 'danger';
      break;
    }
    if (s.severity === 'warning') {
      overallSeverity = 'warning';
    }
  }

  if (spoofingReport.hasSpoofing) {
    overallSeverity = 'danger';
    if (stages.length > 0) {
      const codePoints = [...new Set(spoofingReport.findings.map((f) => f.codePoint))].join(', ');
      stages[0].severity = 'danger';
      stages[0].warnings.push({
        level: 'danger',
        message: `Suspicious Unicode/Bidi spoofing characters detected (${codePoints}). Verify raw characters before running in a shell.`,
      });
    }
  }

  const parseStatus =
    parseErrors.some((e) => e.level === 'error') || stages.length === 0
      ? 'error'
      : parseErrors.length > 0
        ? 'warning'
        : 'ok';

  return {
    raw: input,
    hasInput: true,
    parseStatus,
    parseErrors,
    overallSeverity,
    stages,
  };
}
