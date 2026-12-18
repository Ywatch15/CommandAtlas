/**
 * errorMatcher.js — Pure, deterministic, offline Error Decoder matcher.
 * Shared by the build pipeline (06-gen-search.js / 03-validate.js) and the browser client.
 * Zero AI, zero network calls, zero external dependencies.
 */

const ANSI_REGEX =
  // eslint-disable-next-line no-control-regex
  /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><~]/g;

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'into',
  'is',
  'it',
  'of',
  'on',
  'or',
  'that',
  'the',
  'this',
  'to',
  'was',
  'with',
  'you',
  'your',
]);

const STACK_TRACE_NOISE_PATTERNS = [
  /^\s*at\s+\S+/i,
  /^\s*from\s+\S+:\d+/i,
  /^\s*file\s+"[^"]+",\s+line\s+\d+/i,
  /^\s*traceback\s+\(most recent call last\):?\s*$/i,
  /^\s*goroutine\s+\d+\s+\[/i,
  /^\s*#\d+\s+0x[0-9a-f]+/i,
  /^\s*\d+\s*\|\s*/,
  /^\s*\^+\s*$/,
];

/**
 * Normalise an error string or signature for deterministic matching:
 * - strip ANSI escape codes
 * - lowercase
 * - replace Windows/Unix paths, quoted strings, IPs, UUIDs, hex (7+ chars),
 *   version numbers, and digit runs with `<x>`
 * - collapse whitespace
 *
 * @param {string} raw
 * @returns {string}
 */
export function normaliseErrorInput(raw) {
  if (!raw || typeof raw !== 'string') return '';

  let s = raw.replace(ANSI_REGEX, ' ').toLowerCase();

  // Preserve existing <x> placeholders while replacing variable tokens
  const PLACEHOLDER = '__ca_var_x__';
  s = s.replace(/<x>/g, PLACEHOLDER);

  // Quoted strings (double, single, backtick) -> placeholder
  s = s.replace(/"(?:[^"\\]|\\.)*"/g, PLACEHOLDER);
  s = s.replace(/'(?:[^'\\]|\\.)*'/g, PLACEHOLDER);
  s = s.replace(/`(?:[^`\\]|\\.)*`/g, PLACEHOLDER);

  // Windows UNC & drive paths (e.g. C:\Users\foo\bar.txt, \\server\share\file)
  s = s.replace(/(?:[a-z]:\\|\\\\)[^\s'"`),;]+/g, PLACEHOLDER);

  // Unix absolute / relative paths (e.g. /var/log/syslog, ./foo/bar, ~/.ssh/id_ed25519)
  s = s.replace(/(?:~|\.{1,2})?\/(?:[\w.@-]+\/)*[\w.@-]+/g, PLACEHOLDER);

  // UUIDs
  s = s.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, PLACEHOLDER);

  // IPv4 (with optional :port)
  s = s.replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g, PLACEHOLDER);

  // user@host -> <x>@<x>
  s = s.replace(new RegExp(`[a-z0-9._-]+@${PLACEHOLDER}`, 'g'), `${PLACEHOLDER}@${PLACEHOLDER}`);

  // Hex hashes / addresses (7+ hex chars, optional 0x prefix)
  s = s.replace(/\b(?:0x)?[0-9a-f]{7,}\b/g, (match) =>
    /[0-9]/.test(match) || match.startsWith('0x') ? PLACEHOLDER : match
  );

  // Version numbers (e.g. v1.2.3-alpha.1, 20.11.0)
  s = s.replace(/\bv?\d+(?:\.\d+){1,3}(?:-[a-z0-9.]+)?\b/g, PLACEHOLDER);

  // Remaining digit runs
  s = s.replace(/\b\d+\b/g, PLACEHOLDER);

  // Restore <x> and collapse whitespace
  s = s.replace(new RegExp(PLACEHOLDER, 'g'), '<x>');
  s = s.replace(/\s+/g, ' ').trim();
  // Collapse adjacent "<x> <x>" into single "<x>"
  s = s.replace(/(?:<x>\s*){2,}/g, '<x> ').trim();

  return s;
}

/**
 * Tokenize normalised or plain text into meaningful word tokens (stopwords and <x> removed).
 * @param {string} text
 * @returns {string[]}
 */
export function tokenizeErrorWords(text) {
  if (!text || typeof text !== 'string') return [];
  const cleaned = text
    .toLowerCase()
    .replace(/<x>/g, ' ')
    .replace(/[^a-z0-9_]+/g, ' ');
  const out = [];
  for (const tok of cleaned.split(/\s+/)) {
    if (!tok || tok.length < 2) continue;
    if (STOPWORDS.has(tok)) continue;
    out.push(tok);
  }
  return out;
}

function jaccardSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  if (intersection === 0) return 0;
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Extract candidate lines from raw multi-line input, filtering stack-trace noise.
 * @param {string} rawInput
 * @returns {string[]}
 */
export function extractCandidateLines(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return [];
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.replace(ANSI_REGEX, '').trim())
    .filter((l) => l.length > 0)
    .filter((l) => !STACK_TRACE_NOISE_PATTERNS.some((rx) => rx.test(l)));

  return lines;
}

/**
 * Confidence label for a match score.
 * @param {number} score
 * @returns {'Exact' | 'Close' | 'Possible'}
 */
export function getConfidenceLabel(score) {
  if (score >= 0.95) return 'Exact';
  if (score >= 0.75) return 'Close';
  return 'Possible';
}

function isMeaningfulContainment(shorter, longer) {
  if (!shorter || !longer) return false;
  const stripped = shorter.replace(/<x>/g, '').trim();
  if (stripped.length < 8) return false;
  const tokens = tokenizeErrorWords(shorter);
  if (tokens.length < 2 && !(tokens.length === 1 && tokens[0].length >= 9)) {
    return false;
  }
  return longer.includes(shorter);
}

/**
 * Score a single normalised line against one error index entry.
 * Entry shape: { slug, title, tool, category, signatures: string[], alsoSeenAs?: string[] }
 * @param {string} normLine
 * @param {string[]} lineWords
 * @param {object} entry
 * @returns {{ score: number, matchedSignature: string | null }}
 */
function scoreLineAgainstEntry(normLine, lineWords, entry) {
  let bestScore = 0;
  let bestSig = null;

  const sigs = Array.isArray(entry.signatures) ? entry.signatures : [];
  for (const rawSig of sigs) {
    const normSig = normaliseErrorInput(rawSig);
    if (!normSig) continue;

    if (normLine === normSig) {
      return { score: 1.0, matchedSignature: rawSig };
    }

    if (isMeaningfulContainment(normSig, normLine) || isMeaningfulContainment(normLine, normSig)) {
      if (0.9 > bestScore) {
        bestScore = 0.9;
        bestSig = rawSig;
      }
      continue;
    }

    const sigWords = tokenizeErrorWords(normSig);
    const j = jaccardSimilarity(lineWords, sigWords);
    if (j >= 0.55) {
      const scaled = 0.4 + ((j - 0.55) / 0.45) * 0.45;
      const clamped = Math.min(0.85, Math.max(0.4, Number(scaled.toFixed(4))));
      if (clamped > bestScore) {
        bestScore = clamped;
        bestSig = rawSig;
      }
    }
  }

  // alsoSeenAs token overlap (max 0.6)
  if (bestScore < 0.6 && Array.isArray(entry.alsoSeenAs)) {
    for (const phrase of entry.alsoSeenAs) {
      const phraseWords = tokenizeErrorWords(normaliseErrorInput(phrase));
      const j = jaccardSimilarity(lineWords, phraseWords);
      if (j >= 0.4) {
        const score = Math.min(0.6, Number((0.4 + ((j - 0.4) / 0.6) * 0.2).toFixed(4)));
        if (score > bestScore) {
          bestScore = score;
          bestSig = sigs[0] || phrase;
        }
      }
    }
  }

  return { score: bestScore, matchedSignature: bestSig };
}

/**
 * Match a raw error string (single or multi-line) against the compact error signature index.
 * Returns top 3 matches with score >= 0.4. Below 0.4 returns [].
 *
 * @param {string} rawInput
 * @param {Array<object>} entries
 * @returns {Array<{ slug: string, title: string, tool: string, category: string, score: number, matchedSignature: string, confidence: string }>}
 */
export function matchError(rawInput, entries) {
  if (
    !rawInput ||
    typeof rawInput !== 'string' ||
    !Array.isArray(entries) ||
    entries.length === 0
  ) {
    return [];
  }

  const candidateLines = extractCandidateLines(rawInput);
  if (candidateLines.length === 0) return [];

  // Also consider the joined non-noise text for wrapped multi-line messages
  const candidates =
    candidateLines.length > 1 ? [...candidateLines, candidateLines.join(' ')] : candidateLines;

  const preparedCandidates = candidates
    .map((line) => {
      const norm = normaliseErrorInput(line);
      return { norm, words: tokenizeErrorWords(norm) };
    })
    .filter((c) => c.norm.length > 0 && c.words.length > 0);

  if (preparedCandidates.length === 0) return [];

  const results = [];
  for (const entry of entries) {
    let topScore = 0;
    let topSig = null;

    for (const cand of preparedCandidates) {
      const { score, matchedSignature } = scoreLineAgainstEntry(cand.norm, cand.words, entry);
      if (score > topScore) {
        topScore = score;
        topSig = matchedSignature;
      }
      if (topScore === 1.0) break;
    }

    if (topScore >= 0.4) {
      results.push({
        slug: entry.slug,
        title: entry.title,
        tool: entry.tool,
        category: entry.category,
        score: Number(topScore.toFixed(4)),
        matchedSignature: topSig || entry.signatures?.[0] || '',
        confidence: getConfidenceLabel(topScore),
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  return results.slice(0, 3);
}

/**
 * Fallback for no-match state: return up to `limit` closest errors by token overlap.
 * @param {string} rawInput
 * @param {Array<object>} entries
 * @param {number} [limit=5]
 * @returns {Array<{ slug: string, title: string, tool: string, category: string, overlap: number }>}
 */
export function getClosestErrors(rawInput, entries, limit = 5) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const norm = normaliseErrorInput(rawInput || '');
  const inputWords = tokenizeErrorWords(norm);

  const scored = entries.map((entry) => {
    const entryWords = tokenizeErrorWords(
      [
        entry.title || '',
        entry.tool || '',
        ...(entry.signatures || []),
        ...(entry.alsoSeenAs || []),
      ]
        .map((s) => normaliseErrorInput(s))
        .join(' ')
    );
    const overlap = jaccardSimilarity(inputWords, entryWords);
    return {
      slug: entry.slug,
      title: entry.title,
      tool: entry.tool,
      category: entry.category,
      overlap: Number(overlap.toFixed(4)),
    };
  });

  scored.sort((a, b) => b.overlap - a.overlap || a.slug.localeCompare(b.slug));
  return scored.slice(0, limit);
}
