/**
 * coverageConfig.js — Single source of truth for content coverage gates and warnings.
 */

export const COVERAGE_THRESHOLDS = Object.freeze({
  MIN_INTERVIEW_QUESTIONS: 3,
  MIN_PRACTICE_PROBLEMS: 2,
  MIN_RELATED_COMMANDS: 2,
  MIN_INBOUND_RELATED: 1,
  REQUIRE_PATH_OR_WORKFLOW: true,
  WARN_MISSING: Object.freeze(['task', 'builder', 'visual']),
});
