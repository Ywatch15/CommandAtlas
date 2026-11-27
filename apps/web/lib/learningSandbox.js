/**
 * Lightweight client-side command evaluator for the Learning Path terminal sandbox.
 */

function normalizeCommand(cmd) {
  return String(cmd || '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Evaluates a user-typed sandbox command against the active lab step.
 * @param {string} rawInput
 * @param {{ sandboxCommand: string, expectedOutput: string, commandRef?: string }} step
 * @returns {{ isSuccess: boolean, output: string }}
 */
export function evaluateSandboxCommand(rawInput, step) {
  if (!step) {
    return { isSuccess: false, output: 'No active lab step selected.' };
  }

  const normalizedInput = normalizeCommand(rawInput);
  const normalizedTarget = normalizeCommand(step.sandboxCommand);

  if (!normalizedInput) {
    return {
      isSuccess: false,
      output: `Type or click Run Command to execute: ${step.sandboxCommand}`,
    };
  }

  if (normalizedInput === normalizedTarget) {
    return {
      isSuccess: true,
      output: step.expectedOutput,
    };
  }

  // Allow partial base-command match if user omits quotes differently
  const strippedInput = normalizedInput.replace(/["']/g, '');
  const strippedTarget = normalizedTarget.replace(/["']/g, '');
  if (strippedInput === strippedTarget) {
    return {
      isSuccess: true,
      output: step.expectedOutput,
    };
  }

  return {
    isSuccess: false,
    output: `Command did not match lab target.\nExpected: ${step.sandboxCommand}`,
  };
}
