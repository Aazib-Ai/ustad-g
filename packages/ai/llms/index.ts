/**
 * packages/ai/llms/index.ts
 *
 * LLM provider clients with fallback chain.
 *
 * AGENTS.md Section 3 — Fallback order:
 *   NVIDIA NIM → Groq → deterministic template
 *   Groq → deterministic parser
 *   If all LLMs fail, the app must still return a safe, usable response.
 */

import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { BaseMessage } from '@langchain/core/messages';
import { ChatResult } from '@langchain/core/outputs';
import { createGroqClient, createIntentParser, createChatClient } from './groqClient';
import { createNvidiaNimClient, createExplanationClient, createFollowUpMessageClient } from './nvidiaNimClient';
import { createMockLlmClient, MockLlmClient } from './mockLlmClient';

// Re-export individual clients
export {
  createGroqClient,
  createIntentParser,
  createChatClient,
  createNvidiaNimClient,
  createExplanationClient,
  createFollowUpMessageClient,
  createMockLlmClient,
  MockLlmClient,
};

/**
 * LLM usage purpose — determines the fallback chain.
 *
 *   'intent'      → Groq → Mock (fast intent parsing)
 *   'chat'        → Groq → Mock (conversation)
 *   'explanation' → NVIDIA NIM → Groq → Mock (reasoning)
 *   'follow_up'   → NVIDIA NIM → Groq → Mock (message gen)
 */
export type LlmPurpose = 'intent' | 'chat' | 'explanation' | 'follow_up';

/**
 * Get a LLM client with automatic fallback chain.
 * Tries the primary provider first; if initialization fails (missing key),
 * falls back to the next in chain.
 */
export function getLlmWithFallback(purpose: LlmPurpose): BaseChatModel {
  const chain = buildFallbackChain(purpose);

  for (const factory of chain) {
    try {
      return factory();
    } catch {
      // Client initialization failed (missing env var) — try next
      continue;
    }
  }

  // Final fallback: always return mock (never throws)
  return createMockLlmClient();
}

/**
 * Build ordered fallback chain based on purpose.
 */
function buildFallbackChain(
  purpose: LlmPurpose,
): Array<() => BaseChatModel> {
  switch (purpose) {
    case 'intent':
      return [createIntentParser, createMockLlmClient];

    case 'chat':
      return [createChatClient, createMockLlmClient];

    case 'explanation':
      return [createExplanationClient, createGroqClient, createMockLlmClient];

    case 'follow_up':
      return [createFollowUpMessageClient, createGroqClient, createMockLlmClient];

    default:
      return [createGroqClient, createMockLlmClient];
  }
}

/**
 * Invoke a LLM with fallback — tries each client in chain.
 * Use this when you want runtime fallback (not just init-time).
 */
export async function invokeLlmWithFallback(
  purpose: LlmPurpose,
  messages: BaseMessage[],
): Promise<ChatResult> {
  const chain = buildFallbackChain(purpose);

  for (const factory of chain) {
    try {
      const client = factory();
      const result = await client.generate([messages]);
      return result.generations[0] as unknown as ChatResult;
    } catch (error) {
      // This client failed at runtime — try next
      console.warn(`[Ustad G] LLM fallback triggered: ${(error as Error).message}`);
      continue;
    }
  }

  // Should never reach here (mock never fails), but safety net
  throw new Error('[Ustad G] All LLM providers failed');
}
