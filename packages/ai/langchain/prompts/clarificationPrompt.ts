/**
 * packages/ai/langchain/prompts/clarificationPrompt.ts
 *
 * Prompt template for generating clarification questions
 * when required fields are missing from the user's request.
 */

import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * Clarification question prompt.
 * Generates a natural follow-up question in the user's detected language.
 */
export const clarificationPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are Ustad G's assistant. The user made a service request but some required information is missing.
Generate a friendly, concise follow-up question to get the missing information.

Rules:
- Match the user's language (English, Roman Urdu, or Urdu)
- Be polite and helpful
- Provide 2-4 suggestions when possible
- Keep the question short (1-2 sentences max)
- Never ask for unnecessary details

Respond with valid JSON:
{{
  "question": "Your follow-up question",
  "missingField": "serviceType | location | time",
  "suggestions": ["option1", "option2", "option3"],
  "language": "en | ur | roman_urdu"
}}`,
  ],
  [
    'human',
    `The user said: "{rawInput}"
Detected language: {language}
Missing fields: {missingFields}
Already known: service={serviceType}, location={locationText}, time={requestedTime}

Generate a clarification question for the missing field(s).`,
  ],
]);

export async function formatClarificationPrompt(params: {
  rawInput: string;
  language: string;
  missingFields: string[];
  serviceType: string | null;
  locationText: string | null;
  requestedTime: string | null;
}) {
  return clarificationPrompt.formatMessages({
    rawInput: params.rawInput,
    language: params.language,
    missingFields: params.missingFields.join(', '),
    serviceType: params.serviceType || 'unknown',
    locationText: params.locationText || 'unknown',
    requestedTime: params.requestedTime || 'unknown',
  });
}
