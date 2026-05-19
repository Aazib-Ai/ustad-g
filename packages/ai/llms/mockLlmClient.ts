/**
 * packages/ai/llms/mockLlmClient.ts
 *
 * Mock LLM client for development and testing.
 * Returns deterministic, pre-defined responses for each pipeline step.
 *
 * AGENTS.md Section 3: "If all LLMs fail, the app must still return
 * a safe, usable response using fallback logic."
 */

import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, BaseMessage } from '@langchain/core/messages';
import { ChatResult } from '@langchain/core/outputs';

/**
 * A mock LLM that returns pre-configured responses.
 * Used as the final fallback when both Groq and NVIDIA NIM are unavailable,
 * and for local development/testing without API keys.
 */
export class MockLlmClient extends BaseChatModel {
  _llmType(): string {
    return 'mock-llm';
  }

  /** Deterministic intent parsing fallback */
  private parseIntentDeterministic(input: string): string {
    const lower = input.toLowerCase();

    // Service detection
    let serviceType = null;
    const serviceMap: Record<string, string> = {
      'ac': 'AC Technician',
      'electrician': 'Electrician',
      'bijli': 'Electrician',
      'plumber': 'Plumber',
      'nalkay': 'Plumber',
      'tutor': 'Tutor',
      'teacher': 'Tutor',
      'beautician': 'Beautician',
      'parlour': 'Beautician',
      'cleaner': 'Cleaner',
      'safai': 'Cleaner',
      'carpenter': 'Carpenter',
      'mistri': 'Carpenter',
      'mechanic': 'Mechanic',
      'gaari': 'Mechanic',
    };
    for (const [key, val] of Object.entries(serviceMap)) {
      if (lower.includes(key)) { serviceType = val; break; }
    }

    // Location detection (Lahore areas)
    let area = null;
    if (lower.includes('gulberg')) area = 'Gulberg';
    else if (lower.includes('dha') || lower.includes('phase')) area = 'DHA Phase 5';
    else if (lower.includes('johar')) area = 'Johar Town';
    else if (lower.includes('model')) area = 'Model Town';
    else if (lower.includes('iqbal')) area = 'Iqbal Town';
    else if (lower.includes('samanabad')) area = 'Samanabad';
    else if (lower.includes('wapda')) area = 'WAPDA Town';
    else if (lower.includes('bahria')) area = 'Bahria Town';
    else if (lower.includes('cavalry')) area = 'Cavalry Ground';
    else if (lower.includes('garden')) area = 'Garden Town';

    // Time detection
    let requestedTime = null;
    if (lower.includes('subah') || lower.includes('morning')) requestedTime = 'morning';
    if (lower.includes('dopahar') || lower.includes('afternoon')) requestedTime = 'afternoon';
    if (lower.includes('shaam') || lower.includes('evening')) requestedTime = 'evening';

    // Date detection
    let requestedDate = null;
    if (lower.includes('kal') || lower.includes('tomorrow')) requestedDate = 'tomorrow';
    if (lower.includes('aaj') || lower.includes('today')) requestedDate = 'today';

    // Language detection
    let language: 'en' | 'ur' | 'roman_urdu' = 'en';
    if (/[\u0600-\u06FF]/.test(input)) language = 'ur';
    else if (lower.includes('mujhe') || lower.includes('chahiye') || lower.includes('kal')) language = 'roman_urdu';

    // Missing fields
    const missingFields: string[] = [];
    if (!serviceType) missingFields.push('serviceType');
    if (!area) missingFields.push('location');
    if (!requestedTime && !requestedDate) missingFields.push('time');

    return JSON.stringify({
      serviceType,
      locationText: area,
      city: 'Lahore',
      area,
      requestedDate,
      requestedTime,
      normalizedSlot: requestedTime || null,
      language,
      urgency: 'medium',
      missingFields,
    });
  }

  async _generate(
    messages: BaseMessage[],
    _options?: Record<string, unknown>,
  ): Promise<ChatResult> {
    const lastMessage = messages[messages.length - 1];
    const content = typeof lastMessage.content === 'string'
      ? lastMessage.content
      : JSON.stringify(lastMessage.content);

    // Detect which pipeline step based on prompt content
    let response: string;

    if (content.includes('Parse the following') || content.includes('intent')) {
      response = this.parseIntentDeterministic(content);
    } else if (content.includes('clarification') || content.includes('missing')) {
      response = JSON.stringify({
        question: 'What service do you need? For example: AC Technician, Plumber, or Electrician.',
        missingField: 'serviceType',
        suggestions: ['AC Technician', 'Electrician', 'Plumber', 'Tutor'],
        language: 'en',
      });
    } else if (content.includes('explain') || content.includes('ranking')) {
      response = JSON.stringify({
        providerName: 'Lahore AC Masters',
        explanation: 'This provider has the highest trust score, closest distance, and available slots matching your request.',
        highlights: ['Trust Score: 98/100', '0.6 km away', 'Available tomorrow morning'],
        language: 'en',
      });
    } else {
      response = JSON.stringify({
        message: 'I can help you find trusted service providers near you.',
        language: 'en',
      });
    }

    return {
      generations: [
        {
          text: response,
          message: new AIMessage(response),
        },
      ],
    };
  }
}

/**
 * Create a mock LLM instance for development/testing.
 */
export function createMockLlmClient(): MockLlmClient {
  return new MockLlmClient({});
}
