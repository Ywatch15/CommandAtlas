/**
 * 03-validate.js — Stage 03: Validate all parsed records.
 *
 * ARCHITECTURE.md §2: "03-validate → schema, slugs, links, order"
 *
 * Input:  context.records (from stage 02)
 * Output: none — either passes silently or throws a ValidationError.
 *         Pipeline halts on any failure; nothing partially valid proceeds.
 *
 * Validation rules enforced (all mechanical, per CONTENT_GUIDELINES.md):
 *
 *   R01 slug-filename-match:     slug frontmatter field must exactly match filename.
 *   R02 slug-format:             slug is lowercase, hyphen-separated, ASCII only.
 *   R03 slug-fully-qualified:    multi-word command slugs must include tool name
 *                                (ADR-007 / CONTENT_GUIDELINES.md §2).
 *   R04 slug-globally-unique:    no two records share a slug (commands + workflows).
 *   R05 required-fields:         all required frontmatter fields present and non-null.
 *   R06 field-enum-values:       difficulty, status, supportedOS, supportedShells
 *                                contain only known enum values.
 *   R07 category-canonicalized:  category value is the exact canonical slug form
 *                                of a PROJECT_CONTEXT.md §8 topic (ADR-008).
 *   R08 related-slugs-exist:     relatedCommands, alternatives resolve to known slugs.
 *   R09 workflow-steps-exist:    each steps[].command resolves to a known command slug.
 *   R10 category-file-exists:    category referenced in frontmatter resolves to an
 *                                existing content/categories/*.md file.
 *   R11 category-parent-valid:   category parent (if not null) resolves to another
 *                                category; no circular chains.
 *   R12 body-sections-present:   all 16 required sections present (commands only).
 *   R13 body-sections-ordered:   sections appear in the exact required order.
 *   R14 min-workflow-steps:      workflows must have at least 2 steps.
 */

import fs from 'fs/promises';
import path from 'path';
import { parse as parseYaml } from 'yaml';
import {
  REQUIRED_COMMAND_FIELDS,
  REQUIRED_WORKFLOW_FIELDS,
  REQUIRED_CATEGORY_FIELDS,
  REQUIRED_TASK_FIELDS,
  REQUIRED_ERROR_FIELDS,
  REQUIRED_BUILDER_FIELDS,
  MIN_BUILDER_EXAMPLES,
  BUILDER_QUOTE_MODES,
  BUILDER_JOINERS,
  BADGE_METRICS,
  REQUIRED_COMMAND_SECTIONS,
  REQUIRED_TASK_SECTIONS,
  REQUIRED_ERROR_SECTIONS,
  OPTIONAL_ERROR_SECTIONS,
  TASK_SLUG_PREFIX,
  ERROR_SLUG_PREFIX,
  MIN_TASK_ALSO_ASKED,
  MIN_ERROR_SIGNATURES,
  MAX_ERROR_SIGNATURES,
  MIN_ERROR_ALSO_SEEN_AS,
  MAX_ERROR_ALSO_SEEN_AS,
  DIFFICULTY,
  STATUS,
  SUPPORTED_OS,
  SUPPORTED_SHELL,
  VALID_CATEGORY_SLUGS,
} from '../../packages/shared/constants.js';
import { normaliseErrorInput } from '../../packages/shared/errorMatcher.js';
import { assembleCommand } from '../../packages/shared/commandBuilder.js';

/**
 * @param {object} context
 * @param {Array}  context.records
 * @param {object} _options
 */
export default async function validate(context, _options) {
  const { records } = context;

  const failures = [];
  const warnings = [];

  // Build slug → record map for cross-reference checks (R08, R09, R10).
  const slugMap = buildSlugMap(records, failures);
  const categorySlugSet = new Set(records.filter((r) => r.type === 'category').map((r) => r.slug));
  const errorSignatureMap = new Map();

  for (const record of records) {
    const ctx = { record, slugMap, categorySlugSet, errorSignatureMap, failures, warnings };

    if (record.type === 'command') {
      validateCommand(ctx);
    } else if (record.type === 'task') {
      validateTask(ctx);
    } else if (record.type === 'error') {
      validateError(ctx);
    } else if (record.type === 'builder') {
      validateBuilder(ctx);
    } else if (record.type === 'workflow') {
      validateWorkflow(ctx);
    } else if (record.type === 'category') {
      validateCategory(ctx);
    }
  }

  // R11: category circular parent check (needs all categories read first)
  validateCategoryParentChains(records, categorySlugSet, failures);

  // R15 (Warning): Bidirectionality lint for relatedCommands and alternatives
  validateBidirectionality(records, slugMap, warnings);

  // R17: Validate content/search/synonyms.yaml if present
  if (context.contentDir) {
    await validateSynonymsFile(context.contentDir, records, slugMap, failures);
    await validateBadgesFile(context.contentDir, categorySlugSet, failures);
  }

  if (warnings.length > 0) {
    for (const w of warnings) {
      process.stdout.write(`\n  ${w}`);
    }
    context.warnings = warnings;
  }

  if (failures.length > 0) {
    const err = new Error('Validation failed.');
    err.isValidationError = true;
    err.failures = failures;
    throw err;
  }

  const commandCount = records.filter((r) => r.type === 'command').length;
  const taskCount = records.filter((r) => r.type === 'task').length;
  const errorCount = records.filter((r) => r.type === 'error').length;
  const workflowCount = records.filter((r) => r.type === 'workflow').length;
  const categoryCount = records.filter((r) => r.type === 'category').length;
  process.stdout.write(
    ` → ${commandCount} command(s), ${taskCount} task(s), ${errorCount} error(s), ${workflowCount} workflow(s), ${categoryCount} categor${categoryCount === 1 ? 'y' : 'ies'} — all valid`
  );
}

// ── Slug map ──────────────────────────────────────────────────────────────────

/**
 * Build a map of slug → record. Populates failures for duplicate slugs (R04).
 * Commands and workflows share the same global slug namespace.
 */
function buildSlugMap(records, failures) {
  const map = new Map();
  const builderSlugs = new Map();
  for (const record of records) {
    if (record.type === 'category') continue; // categories have a separate namespace
    if (record.type === 'builder') {
      const existingBuilder = builderSlugs.get(record.slug);
      if (existingBuilder) {
        failures.push({
          file: record.path,
          rule: 'R04-slug-globally-unique',
          message: `Duplicate builder slug "${record.slug}" — also used by ${existingBuilder.path}`,
          hint: 'Each command may have at most one builder file.',
        });
      } else {
        builderSlugs.set(record.slug, record);
      }
      continue;
    }

    const existing = map.get(record.slug);
    if (existing) {
      failures.push({
        file: record.path,
        rule: 'R04-slug-globally-unique',
        message: `Duplicate slug "${record.slug}" — also used by ${existing.path}`,
        hint: 'Slugs must be globally unique across all commands and workflows. For multi-word commands, ensure the slug is fully qualified with the tool name (ADR-007).',
      });
    } else {
      map.set(record.slug, record);
    }
  }
  return map;
}

// ── Command validation ────────────────────────────────────────────────────────

function validateCommand({ record, slugMap, categorySlugSet, failures }) {
  const { frontmatter, body, slug, path: filePath } = record;
  const fm = frontmatter;
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });

  // R01: slug must match filename
  if (fm.slug !== slug) {
    push(
      'R01-slug-filename-match',
      `Frontmatter slug "${fm.slug}" does not match filename "${slug}.md".`,
      'The slug: field must exactly match the filename without the .md extension.'
    );
  }

  // R02: slug format — lowercase, hyphen-separated, ASCII only
  if (fm.slug && !isValidSlugFormat(fm.slug)) {
    push(
      'R02-slug-format',
      `Slug "${fm.slug}" contains invalid characters. Must be lowercase, hyphen-separated, ASCII only.`,
      'Examples: grep, git-commit, docker-run'
    );
  }

  // R03: fully-qualified slug — if the command requires a subcommand to invoke,
  // we check that the slug is fully qualified with the tool name (ADR-007).
  // We map folders representing multi-command tools to their expected tool prefix.
  const subcommandToolMap = {
    git: 'git',
    docker: 'docker',
    kubernetes: 'kubectl',
  };

  if (record.folder) {
    const folderName = record.folder;
    const toolPrefix = subcommandToolMap[folderName];
    if (toolPrefix) {
      // The slug must be the tool itself (e.g. 'git') or start with the tool prefix (e.g. 'git-')
      if (fm.slug && fm.slug !== toolPrefix && !fm.slug.startsWith(`${toolPrefix}-`)) {
        push(
          'R03-slug-fully-qualified',
          `Slug "${fm.slug}" in folder "${folderName}/" must be fully qualified: "${toolPrefix}-${fm.slug}".`,
          `ADR-007: every subcommand slug includes its tool name. "${fm.slug}" in ${folderName}/ must be prefixed with "${toolPrefix}-".`
        );
      }
    }
  }

  // R05: required fields
  for (const field of REQUIRED_COMMAND_FIELDS) {
    if (fm[field] === undefined || fm[field] === null || fm[field] === '') {
      push(
        'R05-required-fields',
        `Missing required frontmatter field: "${field}".`,
        `CONTENT_GUIDELINES.md §4 required fields: ${REQUIRED_COMMAND_FIELDS.join(', ')}`
      );
    }
  }

  // R06: enum values
  if (fm.difficulty && !Object.values(DIFFICULTY).includes(fm.difficulty)) {
    push(
      'R06-field-enum-values',
      `Invalid difficulty "${fm.difficulty}". Must be one of: ${Object.values(DIFFICULTY).join(', ')}.`,
      null
    );
  }
  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push(
      'R06-field-enum-values',
      `Invalid status "${fm.status}". Must be one of: ${Object.values(STATUS).join(', ')}.`,
      null
    );
  }
  if (fm.supportedOS && Array.isArray(fm.supportedOS)) {
    const validOS = Object.values(SUPPORTED_OS);
    for (const os of fm.supportedOS) {
      if (!validOS.includes(os)) {
        push(
          'R06-field-enum-values',
          `Invalid supportedOS value "${os}". Must be one of: ${validOS.join(', ')}.`,
          null
        );
      }
    }
  }
  if (fm.supportedShells && Array.isArray(fm.supportedShells)) {
    const validShells = Object.values(SUPPORTED_SHELL);
    for (const shell of fm.supportedShells) {
      if (!validShells.includes(shell)) {
        push(
          'R06-field-enum-values',
          `Invalid supportedShells value "${shell}". Must be one of: ${validShells.join(', ')}.`,
          null
        );
      }
    }
  }

  // R07: category canonicalization (ADR-008)
  validateCategoryField(fm.category, filePath, failures);

  // R08: relatedCommands and alternatives resolve to known slugs
  if (fm.relatedCommands && Array.isArray(fm.relatedCommands)) {
    for (const ref of fm.relatedCommands) {
      if (!slugMap.has(ref)) {
        push(
          'R08-related-slugs-exist',
          `relatedCommands references unknown slug "${ref}".`,
          'Every relatedCommands entry must match an existing command slug in the corpus.'
        );
      }
    }
  }
  if (fm.alternatives && Array.isArray(fm.alternatives)) {
    for (const ref of fm.alternatives) {
      if (!slugMap.has(ref)) {
        push(
          'R08-related-slugs-exist',
          `alternatives references unknown slug "${ref}".`,
          'Every alternatives entry must match an existing command slug in the corpus.'
        );
      }
    }
  }

  // R10: category file existence
  validateCategoryFileExists(fm.category, filePath, categorySlugSet, failures);

  // R12 + R13: body section presence and order
  validateBodySections(body, REQUIRED_COMMAND_SECTIONS, filePath, failures, {
    hintMissing:
      'If this section is genuinely not applicable, include it with an explicit one-line statement rather than omitting it (CONTENT_GUIDELINES.md §7).',
  });
}

// ── Task (how-to) validation ─────────────────────────────────────────────────

function validateTask({ record, slugMap, categorySlugSet, failures, warnings }) {
  const { frontmatter, body, slug, path: filePath } = record;
  const fm = frontmatter;
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });

  // R01: slug must match filename
  if (fm.slug !== slug) {
    push(
      'R01-slug-filename-match',
      `Frontmatter slug "${fm.slug}" does not match filename "${slug}.md".`,
      'The slug: field must exactly match the filename without the .md extension.'
    );
  }

  // R02: slug format — lowercase, hyphen-separated, ASCII only
  if (fm.slug && !isValidSlugFormat(fm.slug)) {
    push(
      'R02-slug-format',
      `Slug "${fm.slug}" contains invalid characters. Must be lowercase, hyphen-separated, ASCII only.`,
      'Example: how-find-large-files'
    );
  }

  // R03-task: slug must start with "how-"
  if (fm.slug && !String(fm.slug).startsWith(TASK_SLUG_PREFIX)) {
    push(
      'R03-task-slug-prefix',
      `Task slug "${fm.slug}" must start with "${TASK_SLUG_PREFIX}".`,
      'CONTENT_GUIDELINES.md §2: Task files use how-<slug>.md and slug: how-<slug>.'
    );
  }

  // R05: required fields (accept either platforms or legacy supportedOS)
  for (const field of REQUIRED_TASK_FIELDS) {
    const val = field === 'supportedOS' ? (fm.platforms ?? fm.supportedOS) : fm[field];
    const missingArray =
      Array.isArray(val) && val.length === 0 && (field === 'commands' || field === 'supportedOS');
    if (val === undefined || val === null || val === '' || missingArray) {
      push(
        'R05-required-fields',
        `Missing required task field: "${field === 'supportedOS' ? 'platforms' : field}".`,
        `Required task fields: ${REQUIRED_TASK_FIELDS.map((f) => (f === 'supportedOS' ? 'platforms' : f)).join(', ')}`
      );
    }
  }

  // R06: enum values
  if (fm.difficulty && !Object.values(DIFFICULTY).includes(fm.difficulty)) {
    push(
      'R06-field-enum-values',
      `Invalid difficulty "${fm.difficulty}". Must be one of: ${Object.values(DIFFICULTY).join(', ')}.`,
      null
    );
  }
  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push(
      'R06-field-enum-values',
      `Invalid status "${fm.status}". Must be one of: ${Object.values(STATUS).join(', ')}.`,
      null
    );
  }
  if (fm.platforms && Array.isArray(fm.platforms)) {
    const validPlatforms = ['any', 'unix', 'powershell', 'cmd'];
    for (const p of fm.platforms) {
      if (!validPlatforms.includes(p)) {
        push(
          'R06-field-enum-values',
          `Invalid platforms value "${p}". Must be one of: ${validPlatforms.join(', ')}.`,
          null
        );
      }
    }
  }
  if (fm.supportedOS && Array.isArray(fm.supportedOS)) {
    const validOS = Object.values(SUPPORTED_OS);
    for (const os of fm.supportedOS) {
      if (!validOS.includes(os)) {
        push(
          'R06-field-enum-values',
          `Invalid supportedOS value "${os}". Must be one of: ${validOS.join(', ')}.`,
          null
        );
      }
    }
  }

  // R07 + R10: category canonicalized and exists
  validateCategoryField(fm.category, filePath, failures);
  if (!fm.platforms && fm.category && record.folder) {
    const topLevel = fm.category.split('/')[0];
    if (topLevel !== record.folder) {
      push(
        'R07-category-canonicalized',
        `Task category "${fm.category}" does not match folder "${record.folder}/".`,
        `Place this file under content/tasks/${topLevel}/ or update category to match.`
      );
    }
  }
  validateCategoryFileExists(fm.category, filePath, categorySlugSet, failures);

  // R08: commands must resolve to known command slugs
  if (fm.commands !== undefined && !Array.isArray(fm.commands)) {
    push('R05-required-fields', 'Task "commands" field must be an array of command slugs.', null);
  } else if (Array.isArray(fm.commands)) {
    for (const cmdSlug of fm.commands) {
      const target = slugMap.get(cmdSlug);
      if (!target || target.type !== 'command') {
        push(
          'R08-task-commands-exist',
          `Task references unknown command slug "${cmdSlug}".`,
          'Every entry in commands must match an existing command slug in content/commands/.'
        );
      }
    }
  }

  // R08: relatedTasks must resolve to known task slugs
  if (Array.isArray(fm.relatedTasks)) {
    for (const relSlug of fm.relatedTasks) {
      const target = slugMap.get(relSlug);
      if (!target || target.type !== 'task') {
        push(
          'R08-task-related-exist',
          `relatedTasks references unknown task slug "${relSlug}".`,
          'Every entry in relatedTasks must match an existing task slug in content/tasks/.'
        );
      }
    }
  }

  // R12 + R13: body section presence and order
  const taskSections = fm.platforms
    ? ['Short answer', 'Platforms', 'How it works', 'Common mistakes', 'See also']
    : REQUIRED_TASK_SECTIONS;
  validateBodySections(body, taskSections, filePath, failures, {
    hintMissing: `Required task sections in order: ${taskSections.map((s) => `## ${s}`).join(', ')}`,
  });

  // Warning: fewer than 5 alsoAsked paraphrases
  if (!Array.isArray(fm.alsoAsked) || fm.alsoAsked.length < MIN_TASK_ALSO_ASKED) {
    const count = Array.isArray(fm.alsoAsked) ? fm.alsoAsked.length : 0;
    warnings.push(
      `⚠ [R16-min-also-asked] ${slug}: alsoAsked has ${count} phrase(s); at least ${MIN_TASK_ALSO_ASKED} recommended.`
    );
  }
}

// ── Error validation ──────────────────────────────────────────────────────────

function validateError({
  record,
  slugMap,
  categorySlugSet,
  errorSignatureMap,
  failures,
  warnings,
}) {
  const isStrict = process.argv.includes('--strict');
  const { frontmatter, body, slug, path: filePath } = record;
  const fm = frontmatter;
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });
  const pushStrictOrWarn = (rule, message, hint) => {
    if (isStrict) {
      push(rule, message, hint);
    } else {
      warnings.push(`⚠ [${rule}] ${slug}: ${message}`);
    }
  };

  if (fm.slug !== slug) {
    push(
      'R01-slug-filename-match',
      `Frontmatter slug "${fm.slug}" does not match filename "${slug}.md".`,
      'The slug: field must exactly match the filename without the .md extension.'
    );
  }

  if (fm.slug && !isValidSlugFormat(fm.slug)) {
    push(
      'R02-slug-format',
      `Slug "${fm.slug}" contains invalid characters. Must be lowercase, hyphen-separated, ASCII only.`,
      'Example: err-ssh-permission-denied-publickey'
    );
  }

  if (fm.slug && !String(fm.slug).startsWith(ERROR_SLUG_PREFIX)) {
    push(
      'R03-error-slug-prefix',
      `Error slug "${fm.slug}" must start with "${ERROR_SLUG_PREFIX}".`,
      'Error files use err-<slug>.md and slug: err-<slug>.'
    );
  }

  for (const field of REQUIRED_ERROR_FIELDS) {
    const val = fm[field];
    const missingArray =
      Array.isArray(val) &&
      val.length === 0 &&
      (field === 'commands' || field === 'platforms' || field === 'signatures');
    if (val === undefined || val === null || val === '' || missingArray) {
      push(
        'R05-required-fields',
        `Missing required error field: "${field}".`,
        `Required error fields: ${REQUIRED_ERROR_FIELDS.join(', ')}`
      );
    }
  }

  if (fm.difficulty && !Object.values(DIFFICULTY).includes(fm.difficulty)) {
    push(
      'R06-field-enum-values',
      `Invalid difficulty "${fm.difficulty}". Must be one of: ${Object.values(DIFFICULTY).join(', ')}.`,
      null
    );
  }
  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push(
      'R06-field-enum-values',
      `Invalid status "${fm.status}". Must be one of: ${Object.values(STATUS).join(', ')}.`,
      null
    );
  }
  if (fm.platforms !== undefined) {
    if (!Array.isArray(fm.platforms) || fm.platforms.length === 0) {
      push('R05-required-fields', 'Error "platforms" must be a non-empty array.', null);
    } else {
      const validPlatforms = ['any', 'unix', 'powershell', 'cmd'];
      for (const p of fm.platforms) {
        if (!validPlatforms.includes(p)) {
          push(
            'R06-field-enum-values',
            `Invalid platforms value "${p}". Must be one of: ${validPlatforms.join(', ')}.`,
            null
          );
        }
      }
      if (fm.platforms.includes('any') && fm.platforms.length > 1) {
        push(
          'R06-field-enum-values',
          'Error "platforms" cannot combine "any" with other platform names.',
          'Use [any] or a subset of [unix, powershell, cmd].'
        );
      }
    }
  }

  validateCategoryField(fm.category, filePath, failures);
  if (fm.category && record.folder) {
    const topLevel = fm.category.split('/')[0];
    if (topLevel !== record.folder) {
      push(
        'R07-category-canonicalized',
        `Error category "${fm.category}" does not match folder "${record.folder}/".`,
        `Place this file under content/errors/${topLevel}/ or update category to match.`
      );
    }
  }
  validateCategoryFileExists(fm.category, filePath, categorySlugSet, failures);

  // Signatures: 1-6 non-empty strings, globally unique after normalisation
  if (fm.signatures !== undefined) {
    if (
      !Array.isArray(fm.signatures) ||
      fm.signatures.length < MIN_ERROR_SIGNATURES ||
      fm.signatures.length > MAX_ERROR_SIGNATURES
    ) {
      push(
        'R18-error-signatures',
        `Error "signatures" must contain ${MIN_ERROR_SIGNATURES}–${MAX_ERROR_SIGNATURES} strings.`,
        null
      );
    } else {
      for (const sig of fm.signatures) {
        if (typeof sig !== 'string' || !sig.trim()) {
          push('R18-error-signatures', 'Each error signature must be a non-empty string.', null);
          continue;
        }
        const normSig = normaliseErrorInput(sig);
        if (!normSig) {
          push('R18-error-signatures', `Signature "${sig}" normalises to empty string.`, null);
          continue;
        }
        const owner = errorSignatureMap.get(normSig);
        if (owner && owner !== slug) {
          push(
            'R18-duplicate-error-signature',
            `Duplicate normalised error signature "${normSig}" already defined in "${owner}".`,
            'Each error signature must uniquely identify one error entry.'
          );
        } else if (!owner) {
          errorSignatureMap.set(normSig, slug);
        }
      }
    }
  }

  // alsoSeenAs: 3-8 strings (fewer than 3 is warning, error under --strict)
  if (!Array.isArray(fm.alsoSeenAs) || fm.alsoSeenAs.length < MIN_ERROR_ALSO_SEEN_AS) {
    const count = Array.isArray(fm.alsoSeenAs) ? fm.alsoSeenAs.length : 0;
    pushStrictOrWarn(
      'R19-min-error-also-seen-as',
      `alsoSeenAs has ${count} phrase(s); at least ${MIN_ERROR_ALSO_SEEN_AS} required.`,
      null
    );
  } else if (fm.alsoSeenAs.length > MAX_ERROR_ALSO_SEEN_AS) {
    push(
      'R19-max-error-also-seen-as',
      `alsoSeenAs has ${fm.alsoSeenAs.length} phrase(s); maximum is ${MAX_ERROR_ALSO_SEEN_AS}.`,
      null
    );
  }

  // commands must resolve to known command slugs (error)
  if (fm.commands !== undefined && !Array.isArray(fm.commands)) {
    push('R05-required-fields', 'Error "commands" field must be an array of command slugs.', null);
  } else if (Array.isArray(fm.commands)) {
    for (const cmdSlug of fm.commands) {
      const target = slugMap.get(cmdSlug);
      if (!target || target.type !== 'command') {
        push(
          'R08-error-commands-exist',
          `Error references unknown command slug "${cmdSlug}".`,
          'Every entry in commands must match an existing command slug in content/commands/.'
        );
      }
    }
  }

  // relatedTasks / relatedErrors: warning (error under --strict)
  if (Array.isArray(fm.relatedTasks)) {
    for (const relSlug of fm.relatedTasks) {
      const target = slugMap.get(relSlug);
      if (!target || target.type !== 'task') {
        pushStrictOrWarn(
          'R08-error-related-tasks',
          `relatedTasks references unknown task slug "${relSlug}".`,
          null
        );
      }
    }
  }
  if (Array.isArray(fm.relatedErrors)) {
    for (const relSlug of fm.relatedErrors) {
      const target = slugMap.get(relSlug);
      if (!target || target.type !== 'error') {
        pushStrictOrWarn(
          'R08-error-related-errors',
          `relatedErrors references unknown error slug "${relSlug}".`,
          null
        );
      }
    }
  }

  // Body section presence & order (including optional Platform notes & Prevent it before See also)
  const fullOrder = [
    'What it means',
    'Likely causes',
    'How to fix it',
    ...OPTIONAL_ERROR_SECTIONS,
    'See also',
  ];
  validateBodySections(body, REQUIRED_ERROR_SECTIONS, filePath, failures, {
    hintMissing: `Required error sections in order: ${REQUIRED_ERROR_SECTIONS.map((s) => `## ${s}`).join(', ')}`,
  });

  // Also verify optional sections, if present, follow the full canonical order
  const headingPattern = /^##\s+(.+)$/gm;
  const foundOrder = [];
  let m;
  while ((m = headingPattern.exec(body)) !== null) {
    const h = m[1].trim();
    if (fullOrder.includes(h)) foundOrder.push(h);
  }
  for (let i = 1; i < foundOrder.length; i++) {
    if (fullOrder.indexOf(foundOrder[i]) < fullOrder.indexOf(foundOrder[i - 1])) {
      push(
        'R13-body-sections-ordered',
        `Section "## ${foundOrder[i]}" appears before "## ${foundOrder[i - 1]}", violating required order.`,
        `Required order: ${fullOrder.map((s) => `"${s}"`).join(' → ')}`
      );
    }
  }
}

// ── Builder validation ────────────────────────────────────────────────────────

function validateBuilder({ record, slugMap, failures }) {
  const { frontmatter, slug, path: filePath } = record;
  const fm = frontmatter || {};
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });

  for (const field of REQUIRED_BUILDER_FIELDS) {
    if (!(field in fm) || fm[field] === undefined || fm[field] === null || fm[field] === '') {
      push('R05-required-fields', `Missing required builder field: "${field}".`, null);
    }
  }

  if (fm.command && fm.command !== slug) {
    push(
      'R01-slug-filename-match',
      `Builder command "${fm.command}" does not match filename "${slug}.md".`,
      null
    );
  }

  const cmdRec = fm.command ? slugMap.get(fm.command) : null;
  if (fm.command && (!cmdRec || cmdRec.type !== 'command')) {
    push(
      'R08-builder-command-exists',
      `Builder references unknown command slug "${fm.command}".`,
      'The command field must match an existing command under content/commands/.'
    );
  }

  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push('R06-field-enum-values', `Invalid builder status "${fm.status}".`, null);
  }

  const ids = new Set();
  const positions = new Set();

  if (Array.isArray(fm.arguments)) {
    for (const arg of fm.arguments) {
      if (!arg || !arg.id) {
        push('R19-builder-schema', 'Every builder argument must have an "id".', null);
        continue;
      }
      if (ids.has(arg.id)) {
        push('R19-builder-duplicate-id', `Duplicate builder id "${arg.id}".`, null);
      }
      ids.add(arg.id);
      if (typeof arg.position !== 'number' || !Number.isInteger(arg.position)) {
        push('R19-builder-position', `Argument "${arg.id}" must have an integer position.`, null);
      } else if (positions.has(arg.position)) {
        push(
          'R19-builder-duplicate-position',
          `Duplicate argument position ${arg.position} on "${arg.id}".`,
          null
        );
      } else {
        positions.add(arg.position);
      }
      if (arg.quote && !BUILDER_QUOTE_MODES.includes(arg.quote)) {
        push('R06-field-enum-values', `Invalid quote mode "${arg.quote}" on "${arg.id}".`, null);
      }
    }
  }

  if (Array.isArray(fm.options)) {
    for (const opt of fm.options) {
      if (!opt || !opt.id) {
        push('R19-builder-schema', 'Every builder option must have an "id".', null);
        continue;
      }
      if (ids.has(opt.id)) {
        push('R19-builder-duplicate-id', `Duplicate builder id "${opt.id}".`, null);
      }
      ids.add(opt.id);
      if (opt.joiner && !BUILDER_JOINERS.includes(opt.joiner)) {
        push('R06-field-enum-values', `Invalid joiner "${opt.joiner}" on "${opt.id}".`, null);
      }
    }

    for (const opt of fm.options) {
      if (!opt || !opt.id) continue;
      for (const reqId of opt.requires || []) {
        if (!ids.has(reqId)) {
          push(
            'R19-builder-unknown-ref',
            `Option "${opt.id}" requires unknown id "${reqId}".`,
            null
          );
        }
      }
      for (const confId of opt.conflictsWith || []) {
        if (!ids.has(confId)) {
          push(
            'R19-builder-unknown-ref',
            `Option "${opt.id}" conflictsWith unknown id "${confId}".`,
            null
          );
        }
      }
    }
  }

  if (Array.isArray(fm.presets)) {
    for (const preset of fm.presets) {
      for (const key of Object.keys(preset?.values || {})) {
        if (!ids.has(key)) {
          push(
            'R19-builder-unknown-ref',
            `Preset "${preset?.label || 'unnamed'}" references unknown id "${key}".`,
            null
          );
        }
      }
    }
  }

  const examples = Array.isArray(fm.examples) ? fm.examples : [];
  if (examples.length < MIN_BUILDER_EXAMPLES) {
    push(
      'R19-builder-min-examples',
      `Builder "${slug}" has ${examples.length} example(s); at least ${MIN_BUILDER_EXAMPLES} required.`,
      null
    );
  }

  for (let i = 0; i < examples.length; i += 1) {
    const ex = examples[i];
    for (const key of Object.keys(ex?.values || {})) {
      if (!ids.has(key)) {
        push('R19-builder-unknown-ref', `Example #${i + 1} references unknown id "${key}".`, null);
      }
    }
    const { command: actual } = assembleCommand(fm, ex?.values || {});
    if (actual !== ex?.expect) {
      push(
        'R19-builder-example-mismatch',
        `Example #${i + 1} assembled "${actual}" !== expected "${ex?.expect}".`,
        null
      );
    }
  }
}

// ── Workflow validation ───────────────────────────────────────────────────────

function validateWorkflow({ record, slugMap, categorySlugSet, failures, warnings }) {
  const isStrict = process.argv.includes('--strict');
  const { frontmatter, slug, path: filePath } = record;
  const fm = frontmatter;
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });

  // R01
  if (fm.slug !== slug) {
    push(
      'R01-slug-filename-match',
      `Frontmatter slug "${fm.slug}" does not match filename "${slug}.md".`,
      null
    );
  }

  // R02
  if (fm.slug && !isValidSlugFormat(fm.slug)) {
    push('R02-slug-format', `Slug "${fm.slug}" contains invalid characters.`, null);
  }

  // R05
  for (const field of REQUIRED_WORKFLOW_FIELDS) {
    if (fm[field] === undefined || fm[field] === null || fm[field] === '') {
      push('R05-required-fields', `Missing required field: "${field}".`, null);
    }
  }

  // R06
  if (fm.difficulty && !Object.values(DIFFICULTY).includes(fm.difficulty)) {
    push('R06-field-enum-values', `Invalid difficulty "${fm.difficulty}".`, null);
  }
  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push('R06-field-enum-values', `Invalid status "${fm.status}".`, null);
  }

  // R07
  validateCategoryField(fm.category, filePath, failures);

  // R09: each step's command resolves to a known slug
  if (fm.steps && Array.isArray(fm.steps)) {
    // R14: minimum 2 steps
    if (fm.steps.length < 2) {
      push('R14-min-workflow-steps', 'Workflows must have at least 2 steps.', null);
    }
    for (const step of fm.steps) {
      if (!step.command) {
        push('R09-workflow-steps-exist', 'A step is missing its command field.', null);
      } else if (!slugMap.has(step.command)) {
        push(
          'R09-workflow-steps-exist',
          `Step references unknown command slug "${step.command}".`,
          'Every step.command must match an existing command slug in the corpus.'
        );
      }
    }
  }

  // R09b: relatedWorkflows (warning by default, error under --strict)
  if (Array.isArray(fm.relatedWorkflows)) {
    for (const rel of fm.relatedWorkflows) {
      if (!slugMap.has(rel)) {
        const msg = `relatedWorkflows references unknown workflow slug "${rel}".`;
        if (isStrict) {
          push(
            'R09-workflow-related-exist',
            msg,
            'Every entry in relatedWorkflows must match an existing workflow slug in content/workflows/.'
          );
        } else if (warnings) {
          warnings.push(`⚠ [R09-workflow-related-exist] ${slug}: ${msg}`);
        }
      }
    }
  }

  // R10
  validateCategoryFileExists(fm.category, filePath, categorySlugSet, failures);
}

// ── Category validation ───────────────────────────────────────────────────────

function validateCategory({ record, _categorySlugSet, failures }) {
  const { frontmatter, slug, path: filePath } = record;
  const fm = frontmatter;
  const push = (rule, message, hint) => failures.push({ file: filePath, rule, message, hint });

  // R01
  if (fm.slug !== slug) {
    push(
      'R01-slug-filename-match',
      `Slug "${fm.slug}" does not match filename "${slug}.md".`,
      null
    );
  }

  // R07: category slug itself must be canonical
  if (fm.slug && !VALID_CATEGORY_SLUGS.has(fm.slug)) {
    // It might also be a valid sub-category slug (not a top-level topic) —
    // for now we only validate top-level categories. Sub-categories are allowed
    // but their parent must resolve to a top-level canonical slug.
    // We will validate parent chains in validateCategoryParentChains.
  }

  // R05
  for (const field of REQUIRED_CATEGORY_FIELDS) {
    // 'parent' is required but may be null — check for key existence, not truthiness.
    if (!(field in fm)) {
      push(
        'R05-required-fields',
        `Missing required category field: "${field}".`,
        'CONTENT_GUIDELINES.md §6: parent is required but may be explicitly null.'
      );
    }
  }

  // R06
  if (fm.status && !Object.values(STATUS).includes(fm.status)) {
    push('R06-field-enum-values', `Invalid category status "${fm.status}".`, null);
  }
}

// ── Category parent chain validation ─────────────────────────────────────────

function validateCategoryParentChains(records, categorySlugSet, failures) {
  const categoryMap = new Map(records.filter((r) => r.type === 'category').map((r) => [r.slug, r]));

  for (const record of categoryMap.values()) {
    const parent = record.frontmatter.parent;
    if (parent === null || parent === undefined) continue;

    if (!categorySlugSet.has(parent)) {
      failures.push({
        file: record.path,
        rule: 'R11-category-parent-valid',
        message: `Category parent "${parent}" does not resolve to an existing category file.`,
        hint: 'parent must be null or the slug of another existing category.',
      });
      continue;
    }

    // Check for circular reference (walk up the chain, limit to corpus size)
    const visited = new Set([record.slug]);
    let current = parent;
    while (current) {
      if (visited.has(current)) {
        failures.push({
          file: record.path,
          rule: 'R11-category-parent-valid',
          message: `Circular parent reference detected involving slug "${current}".`,
          hint: 'A category cannot be its own ancestor.',
        });
        break;
      }
      visited.add(current);
      const parentRecord = categoryMap.get(current);
      current = parentRecord?.frontmatter?.parent ?? null;
    }
  }
}

// ── Shared helpers ────────────────────────────────────────────────────────────

/**
 * isValidSlugFormat — R02.
 * Slug must be lowercase, ASCII letters/digits, hyphens only. No spaces, no uppercase.
 */
function isValidSlugFormat(slug) {
  return /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(slug) || /^[a-z0-9]$/.test(slug);
}

/**
 * validateCategoryField — R07 (ADR-008).
 *
 * The category field can be:
 *   "linux"                   → top-level canonical slug
 *   "linux/text-processing"   → top-level/sub-category (slash-delimited)
 *
 * The top-level segment must be a valid canonical slug.
 */
function validateCategoryField(category, filePath, failures) {
  if (!category) return;

  const topLevel = category.split('/')[0];
  if (!VALID_CATEGORY_SLUGS.has(topLevel)) {
    const validList = [...VALID_CATEGORY_SLUGS].join(', ');
    failures.push({
      file: filePath,
      rule: 'R07-category-canonicalized',
      message: `Category "${category}" has invalid top-level segment "${topLevel}".`,
      hint: `Top-level category must be the lowercase-hyphenated form of a canonical topic (ADR-008). Valid: ${validList}`,
    });
  }
}

/**
 * validateCategoryFileExists — R10.
 * The top-level segment of category must correspond to an existing categories/*.md file.
 */
function validateCategoryFileExists(category, filePath, categorySlugSet, failures) {
  if (!category) return;
  const topLevel = category.split('/')[0];
  if (VALID_CATEGORY_SLUGS.has(topLevel) && !categorySlugSet.has(topLevel)) {
    failures.push({
      file: filePath,
      rule: 'R10-category-file-exists',
      message: `Category "${topLevel}" is valid but no content/categories/${topLevel}.md file exists.`,
      hint: `Create content/categories/${topLevel}.md before referencing it in frontmatter.`,
    });
  }
}

/**
 * validateBodySections — R12 + R13.
 *
 * Checks that all required H2 sections are present (R12) and in the exact
 * required order (R13) for commands and tasks.
 */
function validateBodySections(body, required, filePath, failures, { hintMissing = null } = {}) {
  const headingPattern = /^##\s+(.+)$/gm;
  const foundSections = [];
  let match;
  while ((match = headingPattern.exec(body)) !== null) {
    foundSections.push(match[1].trim());
  }

  for (const section of required) {
    if (!foundSections.includes(section)) {
      failures.push({
        file: filePath,
        rule: 'R12-body-sections-present',
        message: `Missing required section: "## ${section}"`,
        hint: hintMissing,
      });
    }
  }

  const foundRequired = foundSections.filter((s) => required.includes(s));
  for (let i = 0; i < foundRequired.length; i++) {
    const expectedIndex = required.indexOf(foundRequired[i]);
    if (i > 0) {
      const prevExpectedIndex = required.indexOf(foundRequired[i - 1]);
      if (expectedIndex < prevExpectedIndex) {
        failures.push({
          file: filePath,
          rule: 'R13-body-sections-ordered',
          message: `Section "## ${foundRequired[i]}" appears before "## ${foundRequired[i - 1]}", violating required order.`,
          hint: `Required order: ${required.map((s) => `"${s}"`).join(' → ')}`,
        });
      }
    }
  }
}

/**
 * validateBidirectionality — R15 (Warning).
 * Flags asymmetric relatedCommands or alternatives references.
 */
function validateBidirectionality(records, slugMap, warnings) {
  const commands = records.filter((r) => r.type === 'command');

  for (const cmd of commands) {
    const fm = cmd.frontmatter || {};
    const related = fm.relatedCommands || [];
    const alternatives = fm.alternatives || [];

    for (const ref of related) {
      const target = slugMap.get(ref);
      if (target) {
        const targetFm = target.frontmatter || {};
        const targetRefs = [...(targetFm.relatedCommands || []), ...(targetFm.alternatives || [])];
        if (!targetRefs.includes(cmd.slug)) {
          warnings.push(
            `⚠ [R15-bidirectionality] ${cmd.slug} references "${ref}" in relatedCommands, but "${ref}" does not reference back to ${cmd.slug}`
          );
        }
      }
    }

    for (const ref of alternatives) {
      const target = slugMap.get(ref);
      if (target) {
        const targetFm = target.frontmatter || {};
        const targetRefs = [...(targetFm.relatedCommands || []), ...(targetFm.alternatives || [])];
        if (!targetRefs.includes(cmd.slug)) {
          warnings.push(
            `⚠ [R15-bidirectionality] ${cmd.slug} references "${ref}" in alternatives, but "${ref}" does not reference back to ${cmd.slug}`
          );
        }
      }
    }
  }
}

/**
 * validateSynonymsFile — R17.
 * Verifies every target in content/search/synonyms.yaml resolves to a real command slug or tag.
 */
async function validateSynonymsFile(contentDir, records, slugMap, failures) {
  const synPath = path.join(contentDir, 'search', 'synonyms.yaml');
  let raw;
  try {
    raw = await fs.readFile(synPath, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') return;
    failures.push({
      file: synPath,
      rule: 'R17-synonym-target-valid',
      message: `Unable to read synonyms file: ${err.message}`,
      hint: null,
    });
    return;
  }

  let parsed;
  try {
    parsed = parseYaml(raw);
  } catch (err) {
    failures.push({
      file: synPath,
      rule: 'R17-synonym-target-valid',
      message: `Invalid YAML in synonyms file: ${err.message}`,
      hint: null,
    });
    return;
  }

  const synMap = parsed?.synonyms;
  if (!synMap || typeof synMap !== 'object' || Array.isArray(synMap)) {
    failures.push({
      file: synPath,
      rule: 'R17-synonym-target-valid',
      message: 'synonyms.yaml must define a top-level "synonyms:" mapping.',
      hint: null,
    });
    return;
  }

  const allTags = new Set();
  for (const r of records) {
    if (r.type === 'category') continue;
    for (const tag of r.frontmatter?.tags || []) {
      allTags.add(String(tag).toLowerCase());
    }
  }

  for (const [term, targets] of Object.entries(synMap)) {
    if (['__proto__', 'constructor', 'prototype'].includes(term)) {
      failures.push({
        file: synPath,
        rule: 'R17-synonym-target-valid',
        message: `Forbidden key "${term}" in synonyms.yaml.`,
        hint: null,
      });
      continue;
    }
    if (!Array.isArray(targets) || targets.length === 0) {
      failures.push({
        file: synPath,
        rule: 'R17-synonym-target-valid',
        message: `Synonym "${term}" must map to a non-empty array of command slugs or tags.`,
        hint: null,
      });
      continue;
    }
    for (const t of targets) {
      const targetStr = String(t).toLowerCase().trim();
      const rec = slugMap.get(targetStr);
      const isValidCommand = Boolean(rec && rec.type === 'command');
      const isValidTag = allTags.has(targetStr);
      if (!isValidCommand && !isValidTag) {
        failures.push({
          file: synPath,
          rule: 'R17-synonym-target-valid',
          message: `Synonym "${term}" targets unknown command or tag "${targetStr}".`,
          hint: 'Every synonym target must be an existing command slug or canonical tag.',
        });
      }
    }
  }
}

/**
 * validateBadgesFile — R20.
 * Verifies content/badges.yaml rules: valid metric, positive threshold, and valid optional topic.
 */
async function validateBadgesFile(contentDir, categorySlugSet, failures) {
  const badgesPath = path.join(contentDir, 'badges.yaml');
  let raw;
  try {
    raw = await fs.readFile(badgesPath, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') return;
    failures.push({
      file: badgesPath,
      rule: 'R20-badges-valid',
      message: `Unable to read badges file: ${err.message}`,
      hint: null,
    });
    return;
  }

  let parsed;
  try {
    parsed = parseYaml(raw);
  } catch (err) {
    failures.push({
      file: badgesPath,
      rule: 'R20-badges-valid',
      message: `Invalid YAML in badges.yaml: ${err.message}`,
      hint: null,
    });
    return;
  }

  const list = parsed?.badges;
  if (!Array.isArray(list)) {
    failures.push({
      file: badgesPath,
      rule: 'R20-badges-valid',
      message: 'badges.yaml must define a top-level "badges:" array.',
      hint: null,
    });
    return;
  }

  const ids = new Set();
  for (const b of list) {
    if (!b || !b.id || !b.title || !b.description || !b.rule) {
      failures.push({
        file: badgesPath,
        rule: 'R20-badges-valid',
        message: 'Every badge must have id, title, description, and rule.',
        hint: null,
      });
      continue;
    }
    if (ids.has(b.id)) {
      failures.push({
        file: badgesPath,
        rule: 'R20-badges-duplicate-id',
        message: `Duplicate badge id "${b.id}".`,
        hint: null,
      });
    }
    ids.add(b.id);
    if (!BADGE_METRICS.includes(b.rule.metric)) {
      failures.push({
        file: badgesPath,
        rule: 'R20-badges-unknown-metric',
        message: `Badge "${b.id}" uses unknown metric "${b.rule.metric}".`,
        hint: `Valid metrics: ${BADGE_METRICS.join(', ')}`,
      });
    }
    if (typeof b.rule.threshold !== 'number' || b.rule.threshold <= 0) {
      failures.push({
        file: badgesPath,
        rule: 'R20-badges-threshold',
        message: `Badge "${b.id}" must have a positive numeric threshold.`,
        hint: null,
      });
    }
    if (b.rule.topic && !categorySlugSet.has(b.rule.topic)) {
      failures.push({
        file: badgesPath,
        rule: 'R20-badges-unknown-topic',
        message: `Badge "${b.id}" references unknown topic "${b.rule.topic}".`,
        hint: null,
      });
    }
  }
}
