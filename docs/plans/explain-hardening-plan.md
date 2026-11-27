# Implementation Plan: Harden Explain Command Tokenizer & Parser

**Date:** 2026-11-27
**Files:**

- `apps/web/lib/explain/deconstructor.js`
- `apps/web/app/(app)/explain/ExplainPageClient.jsx`
- `apps/web/components/explain/CommandBreakdownCard.jsx`
- `apps/web/tests/explain-deconstructor.test.js`

## Requirements Covered

1. **Empty / Operator-Only Input (`| && ;;;`):** Return explicit `parseErrors` (`OPERATOR_ONLY`) and `parseStatus: 'error'` so the UI shows a syntax alert instead of blank/placeholder output.
2. **Dangling Syntax Detection:** Detect and report:
   - Trailing line-continuation backslash (`cmd \`, odd trailing backslash count).
   - Leading operators (`&& cmd`, `| grep`), trailing pipe/chain operators (`ls |`, `ls &&`), and consecutive operators (`ls | && grep`).
   - Unclosed single (`'`) or double (`"`) quotes (`UNCLOSED_QUOTE`).
   - Dangling redirection without target (`ls >`).
3. **Quote-Aware & Escape-Aware Splitting:** Ignore `|`, `&&`, `||`, and `;` inside single/double quotes and when escaped (`\|`, `\;`, `\&\&`).
4. **Flag Normalization:** Split bundled short flags (`-rf` -> `-r`, `-f`) for lookup and danger checks; match `key=value` flags (`--dry-run=false` -> `--dry-run`) while preserving `inlineArg`.
5. **Prefixes & Redirections:** Label leading `VAR=val` (including quoted values like `NODE_ENV="prod"`) as `env` prefix tokens before base command resolution, and tag `>`, `>>`, `2>&1`, `<` (plus `2>`, `&>`) as `redirect` tokens.

## Verification

- TDD: Write failing tests first in `apps/web/tests/explain-deconstructor.test.js`.
- Verify `npm run lint` (0 errors/warnings), unit tests pass, and `http://localhost:4400/explain` renders HTTP 200.
