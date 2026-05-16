/**
 * packages/shared/validation/env.validation.ts
 *
 * Shared environment variable validation utilities.
 * Used by both the mobile app (Expo) and Supabase Edge Functions (Deno).
 *
 * Provides helpers to:
 *   - Require env vars with clear error messages
 *   - Read optional env vars with defaults
 *   - Validate groups of vars at once
 *   - Format missing-var errors for developer clarity
 */

// ─── Types ───────────────────────────────────────────────────────────

export interface EnvVarSpec {
  /** Environment variable name */
  name: string;
  /** Whether this variable is required (default: true) */
  required?: boolean;
  /** Default value if optional and not set */
  defaultValue?: string;
  /** Human-readable description for error messages */
  description?: string;
}

export interface EnvValidationResult {
  valid: boolean;
  values: Record<string, string>;
  missing: string[];
  errors: string[];
}

// ─── Core Helpers ────────────────────────────────────────────────────

/**
 * Read an environment variable from the runtime.
 * Works in both Expo (process.env) and Deno (Deno.env.get) environments.
 */
function readEnvVar(name: string): string | undefined {
  // Deno runtime (Supabase Edge Functions)
  if (typeof globalThis !== 'undefined' && 'Deno' in globalThis) {
    return (globalThis as any).Deno.env.get(name);
  }

  // Node / Expo runtime
  if (typeof process !== 'undefined' && process.env) {
    return process.env[name];
  }

  return undefined;
}

/**
 * Require an environment variable. Throws if not set.
 *
 * @param name - The environment variable name
 * @param description - Optional description for the error message
 * @returns The value of the environment variable
 * @throws Error if the variable is not set or empty
 *
 * @example
 * const apiKey = requireEnvVar('GROQ_API_KEY', 'Groq LLM API key');
 */
export function requireEnvVar(name: string, description?: string): string {
  const value = readEnvVar(name);

  if (!value || value.trim() === '') {
    const desc = description ? ` (${description})` : '';
    throw new Error(
      `❌ Missing required environment variable: ${name}${desc}\n` +
      `   → Set this in your .env file or Supabase Edge Function secrets.\n` +
      `   → See .env.example for reference.`
    );
  }

  return value.trim();
}

/**
 * Read an optional environment variable with a default fallback.
 *
 * @param name - The environment variable name
 * @param defaultValue - Default value if not set
 * @returns The value of the environment variable, or the default
 *
 * @example
 * const env = optionalEnvVar('APP_ENV', 'development');
 */
export function optionalEnvVar(name: string, defaultValue: string = ''): string {
  const value = readEnvVar(name);
  return value && value.trim() !== '' ? value.trim() : defaultValue;
}

/**
 * Validate a group of environment variables at once.
 * Collects ALL missing vars before throwing (not just the first one).
 *
 * @param specs - Array of env var specifications
 * @returns Validation result with values and any errors
 *
 * @example
 * const result = validateEnvGroup([
 *   { name: 'GROQ_API_KEY', description: 'Groq LLM API key' },
 *   { name: 'GROQ_MODEL', required: false, defaultValue: 'llama-3.3-70b-versatile' },
 * ]);
 */
export function validateEnvGroup(specs: EnvVarSpec[]): EnvValidationResult {
  const values: Record<string, string> = {};
  const missing: string[] = [];
  const errors: string[] = [];

  for (const spec of specs) {
    const isRequired = spec.required !== false; // default true
    const value = readEnvVar(spec.name);

    if (!value || value.trim() === '') {
      if (isRequired) {
        missing.push(spec.name);
        const desc = spec.description ? ` — ${spec.description}` : '';
        errors.push(`  • ${spec.name}${desc}`);
      } else {
        values[spec.name] = spec.defaultValue ?? '';
      }
    } else {
      values[spec.name] = value.trim();
    }
  }

  return {
    valid: missing.length === 0,
    values,
    missing,
    errors,
  };
}

/**
 * Format a clear, actionable error message for missing environment variables.
 *
 * @param groupName - Name of the variable group (e.g., "LLM Providers", "Google Maps")
 * @param missing - Array of missing variable names
 * @returns Formatted error string
 *
 * @example
 * throw new Error(formatMissingVarsError('LLM Providers', ['GROQ_API_KEY']));
 */
export function formatMissingVarsError(groupName: string, errors: string[]): string {
  return (
    `\n` +
    `╔══════════════════════════════════════════════════════════╗\n` +
    `║  ❌ MISSING ENVIRONMENT VARIABLES — ${groupName.toUpperCase().padEnd(20)}║\n` +
    `╠══════════════════════════════════════════════════════════╣\n` +
    `║                                                          ║\n` +
    errors.map(e => `║ ${e.padEnd(57)}║`).join('\n') + '\n' +
    `║                                                          ║\n` +
    `║  → Check .env.example for the full variable list.        ║\n` +
    `║  → For Edge Functions: supabase secrets set KEY=VALUE     ║\n` +
    `╚══════════════════════════════════════════════════════════╝\n`
  );
}

/**
 * Validate a group and throw a formatted error if any required vars are missing.
 * Convenience wrapper combining validateEnvGroup + formatMissingVarsError.
 *
 * @param groupName - Human-readable group name for error messages
 * @param specs - Array of env var specifications
 * @returns Record of validated values
 * @throws Error with formatted message if any required vars are missing
 */
export function requireEnvGroup(
  groupName: string,
  specs: EnvVarSpec[]
): Record<string, string> {
  const result = validateEnvGroup(specs);

  if (!result.valid) {
    throw new Error(formatMissingVarsError(groupName, result.errors));
  }

  return result.values;
}
