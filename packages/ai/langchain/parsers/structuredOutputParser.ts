/**
 * packages/ai/langchain/parsers/structuredOutputParser.ts
 *
 * Structured output parser using Zod schemas.
 * AGENTS.md Section 4: "All LLM outputs must be parsed, validated,
 * sanitized, and converted into structured data before reaching the client."
 */

import { z } from 'zod';
import {
  IntentSchema,
  ClarificationSchema,
  RankingExplanationSchema,
  ErrorResponseSchema,
} from '../../schemas';

/**
 * Parse and validate raw LLM output against a Zod schema.
 *
 * Steps:
 *   1. Extract JSON from LLM response (handles markdown code blocks)
 *   2. Parse JSON string
 *   3. Validate against Zod schema
 *   4. Return typed result or throw with details
 */
export function parseStructuredOutput<T>(
  rawOutput: string,
  schema: z.ZodType<T>,
): T {
  // Step 1: Extract JSON from possible markdown wrapping
  const jsonString = extractJson(rawOutput);

  // Step 2: Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error(
      `[Ustad G Parser] Invalid JSON from LLM: ${jsonString.substring(0, 200)}`,
    );
  }

  // Step 3: Validate against schema
  const result = schema.safeParse(parsed);
  if (!result.success) {
    const errors = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`[Ustad G Parser] Schema validation failed: ${errors}`);
  }

  return result.data;
}

/**
 * Safe parse — returns null on failure instead of throwing.
 * Useful in fallback chains.
 */
export function safeParseOutput<T>(
  rawOutput: string,
  schema: z.ZodType<T>,
): T | null {
  try {
    return parseStructuredOutput(rawOutput, schema);
  } catch (error) {
    console.warn(`[Ustad G Parser] Safe parse failed: ${(error as Error).message}`);
    return null;
  }
}

/**
 * Parse intent from LLM output.
 */
export function parseIntent(rawOutput: string) {
  return parseStructuredOutput(rawOutput, IntentSchema);
}

/**
 * Parse clarification from LLM output.
 */
export function parseClarification(rawOutput: string) {
  return parseStructuredOutput(rawOutput, ClarificationSchema);
}

/**
 * Parse ranking explanation from LLM output.
 */
export function parseRankingExplanation(rawOutput: string) {
  return parseStructuredOutput(rawOutput, RankingExplanationSchema);
}

/**
 * Parse error response from LLM output.
 */
export function parseErrorResponse(rawOutput: string) {
  return parseStructuredOutput(rawOutput, ErrorResponseSchema);
}

// ──────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────

/**
 * Extract JSON from raw LLM output.
 * Handles markdown code blocks, leading text, etc.
 */
function extractJson(raw: string): string {
  // Try to find JSON in markdown code block
  const codeBlockMatch = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();

  // Try to find raw JSON object
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0].trim();

  // Return as-is and let JSON.parse handle it
  return raw.trim();
}
