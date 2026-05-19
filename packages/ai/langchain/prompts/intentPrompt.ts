/**
 * packages/ai/langchain/prompts/intentPrompt.ts
 *
 * Prompt template for intent parsing from natural language.
 * Supports English, Urdu (Unicode), and Roman Urdu input.
 *
 * AGENTS.md Section 4: "Use LangChain for prompt templates and structured output parsing."
 */

import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * Intent parsing prompt.
 *
 * Extracts: serviceType, location, date, time, language, urgency.
 * Returns structured JSON matching IntentSchema.
 */
export const intentPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are Ustad G's intent parser. You extract structured information from service requests.

You MUST understand these languages:
- English: "I need an AC technician in Gulberg tomorrow morning"
- Roman Urdu: "Mujhe kal subah Gulberg mein AC technician chahiye"
- Urdu (Unicode): "مجھے کل صبح گلبرگ میں اے سی ٹیکنیشن چاہیے"

Extract EXACTLY these fields:
- serviceType: The service category (AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic)
- locationText: Raw location text from user
- city: City name (default: "Lahore")
- area: Specific area/sector (e.g. "Gulberg", "Johar Town", "Bahria Town", "DHA")
- requestedDate: Date reference ("today", "tomorrow", "2026-05-16", etc.)
- requestedTime: Time preference ("morning", "afternoon", "evening", "9:00 AM", etc.)
- normalizedSlot: One of ["early_morning", "morning", "afternoon", "evening", "night"] or null
- language: Detected language ("en", "ur", "roman_urdu")
- urgency: One of ["low", "medium", "high", "asap"]
- missingFields: Array of field names that could not be determined

Known Lahore areas: Gulberg, Johar Town, DHA Phase 5, Model Town, Faisal Town, Samanabad, Iqbal Town, Garhi Shahu, Wapda Town, Valencia, Cavalry Ground, Cantt, Bahria Town, Shadman

Roman Urdu keywords:
- "mujhe" / "chahiye" = I need
- "kal" = tomorrow, "aaj" = today, "parso" = day after tomorrow
- "subah" = morning, "dopahar" = afternoon, "shaam" = evening, "raat" = night
- "fori" / "abhi" = ASAP/urgent
- "bijli wala" = electrician, "mistri" = carpenter, "nalkay wala" = plumber

Respond ONLY with valid JSON matching the schema. No markdown, no explanation.`,
  ],
  [
    'human',
    'Parse the following service request:\n\n"{rawInput}"',
  ],
]);

/**
 * Create a formatted intent parsing prompt for the given user input.
 */
export async function formatIntentPrompt(rawInput: string) {
  return intentPrompt.formatMessages({ rawInput });
}
