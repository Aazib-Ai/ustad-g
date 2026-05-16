/**
 * packages/ai/llms/groqClient.ts
 *
 * Groq LLM client via LangChain.
 * AGENTS.md Section 3: Used for fast intent parsing, chat, clarification.
 *
 * Environment variables (server-only, Edge Function secrets):
 *   GROQ_API_KEY  — API key
 *   GROQ_MODEL    — Model name (default: llama-3.3-70b-versatile)
 */

import { ChatGroq } from '@langchain/groq';

/** Default Groq model for Ustad G */
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

/**
 * Create a Groq LLM instance.
 * Call this inside Edge Functions only — never in mobile code.
 */
export function createGroqClient(options?: {
  temperature?: number;
  maxTokens?: number;
  model?: string;
}): ChatGroq {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (!apiKey) {
    throw new Error(
      '[Ustad G] GROQ_API_KEY is not set. This must run inside a Supabase Edge Function.'
    );
  }

  const model = Deno.env.get('GROQ_MODEL') || options?.model || DEFAULT_GROQ_MODEL;

  return new ChatGroq({
    apiKey,
    model,
    temperature: options?.temperature ?? 0.1,
    maxTokens: options?.maxTokens ?? 1024,
  });
}

/**
 * Groq client configured for intent parsing.
 * Low temperature for deterministic extraction.
 */
export function createIntentParser(): ChatGroq {
  return createGroqClient({
    temperature: 0,
    maxTokens: 512,
  });
}

/**
 * Groq client configured for chat/conversation.
 * Slightly higher temperature for natural responses.
 */
export function createChatClient(): ChatGroq {
  return createGroqClient({
    temperature: 0.3,
    maxTokens: 1024,
  });
}
