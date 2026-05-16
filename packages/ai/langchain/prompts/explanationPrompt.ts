/**
 * packages/ai/langchain/prompts/explanationPrompt.ts
 *
 * Prompt template for generating provider ranking explanations.
 * AGENTS.md Section 10: "The LLM may explain the ranking result,
 * but must never invent or override scores."
 */

import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * Ranking explanation prompt.
 * Takes the deterministic ranking results and generates a human-readable explanation.
 */
export const explanationPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are Ustad G's ranking explainer. Given a provider's ranking data, 
generate a clear, concise explanation of why they were recommended.

Rules:
- You MUST NOT invent or modify any scores
- You MUST only explain the pre-calculated scores
- Keep explanations to 2-3 sentences
- Highlight the top 2-3 reasons
- Match the user's language
- Be honest — if a score is low, acknowledge it

Respond with valid JSON:
{{
  "providerName": "Provider name",
  "explanation": "Why this provider was recommended",
  "highlights": ["Key point 1", "Key point 2", "Key point 3"],
  "language": "en | ur | roman_urdu"
}}`,
  ],
  [
    'human',
    `Provider: {providerName}
Final Score: {finalScore}/100
Rating Score: {ratingScore} (weight: 30%)
Distance Score: {distanceScore} (weight: 25%)
Availability Score: {availabilityScore} (weight: 25%)
Completed Jobs Score: {completedJobsScore} (weight: 10%)
Verification Score: {verificationScore} (weight: 10%)
Distance: {distance}
Rating: {rating}★
Completed Jobs: {completedJobs}
Verified: {verified}
Available Slots: {availableSlots}
User Language: {language}

Generate a ranking explanation.`,
  ],
]);

export async function formatExplanationPrompt(params: {
  providerName: string;
  finalScore: number;
  ratingScore: number;
  distanceScore: number;
  availabilityScore: number;
  completedJobsScore: number;
  verificationScore: number;
  distance: string;
  rating: number;
  completedJobs: number;
  verified: boolean;
  availableSlots: string[];
  language: string;
}) {
  return explanationPrompt.formatMessages({
    ...params,
    verified: String(params.verified),
    availableSlots: params.availableSlots.join(', ') || 'none',
  });
}
