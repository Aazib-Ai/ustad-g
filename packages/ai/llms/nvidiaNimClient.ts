/**
 * packages/ai/llms/nvidiaNimClient.ts
 *
 * NVIDIA NIM LLM client via LangChain ChatOpenAI (compatible API).
 * AGENTS.md Section 3: Used for recommendation explanations,
 * follow-up message generation, and advanced multi-step reasoning.
 *
 * Environment variables (server-only):
 *   NVIDIA_NIM_API_KEY    — API key
 *   NVIDIA_NIM_BASE_URL   — API base URL
 *   NVIDIA_NIM_MODEL      — Model name
 */

import { ChatOpenAI } from '@langchain/openai';

/** Default NVIDIA NIM settings */
const DEFAULT_NIM_MODEL = 'meta/llama-3.1-70b-instruct';
const DEFAULT_NIM_BASE_URL = 'https://integrate.api.nvidia.com/v1';

/**
 * Create a NVIDIA NIM LLM instance via OpenAI-compatible API.
 * Call this inside Edge Functions only — never in mobile code.
 */
export function createNvidiaNimClient(options?: {
  temperature?: number;
  maxTokens?: number;
  model?: string;
}): ChatOpenAI {
  const apiKey = Deno.env.get('NVIDIA_NIM_API_KEY');
  if (!apiKey) {
    throw new Error(
      '[Ustad G] NVIDIA_NIM_API_KEY is not set. This must run inside a Supabase Edge Function.'
    );
  }

  const baseURL = Deno.env.get('NVIDIA_NIM_BASE_URL') || DEFAULT_NIM_BASE_URL;
  const model = Deno.env.get('NVIDIA_NIM_MODEL') || options?.model || DEFAULT_NIM_MODEL;

  return new ChatOpenAI({
    openAIApiKey: apiKey,
    modelName: model,
    temperature: options?.temperature ?? 0.2,
    maxTokens: options?.maxTokens ?? 1024,
    configuration: {
      baseURL,
    },
  });
}

/**
 * NIM client configured for ranking explanations.
 */
export function createExplanationClient(): ChatOpenAI {
  return createNvidiaNimClient({
    temperature: 0.3,
    maxTokens: 512,
  });
}

/**
 * NIM client configured for follow-up message generation.
 */
export function createFollowUpMessageClient(): ChatOpenAI {
  return createNvidiaNimClient({
    temperature: 0.4,
    maxTokens: 256,
  });
}
