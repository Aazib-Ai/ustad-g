/**
 * _shared/intent.ts — Intent parsing via Groq LLM with mock fallback
 */

export interface ParsedIntent {
  serviceType: string | null;
  locationText: string | null;
  city: string;
  area: string | null;
  requestedDate: string | null;
  requestedTime: string | null;
  normalizedSlot: string | null;
  language: 'en' | 'ur' | 'roman_urdu';
  urgency: 'low' | 'medium' | 'high' | 'asap';
  missingFields: string[];
}

const SYSTEM_PROMPT = `You are Ustad G's intent parser. Extract structured information from service requests.

You MUST understand: English, Roman Urdu, Urdu (Unicode).

Extract EXACTLY these fields as JSON:
- serviceType: Service category (AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic) or null
- locationText: Raw location text or null
- city: City name (default: "Lahore")
- area: Specific sector (Gulberg, Johar Town, Bahria Town, DHA, etc.) or null
- requestedDate: Date reference ("today", "tomorrow", "2026-05-18") or null
- requestedTime: Time preference ("morning", "afternoon", "evening", "9:00 AM") or null
- normalizedSlot: One of ["early_morning","morning","afternoon","evening","night"] or null
- language: "en" | "ur" | "roman_urdu"
- urgency: "low" | "medium" | "high" | "asap"
- missingFields: Array of field names that could not be determined

Roman Urdu: "mujhe"/"chahiye"=I need, "kal"=tomorrow, "aaj"=today, "subah"=morning, "dopahar"=afternoon, "shaam"=evening, "fori"/"abhi"=ASAP, "bijli wala"=electrician, "mistri"=carpenter, "nalkay wala"=plumber

Respond ONLY with valid JSON. No markdown.`;

/**
 * Parse intent using Groq API directly (no LangChain dependency).
 */
export async function parseIntent(rawInput: string): Promise<ParsedIntent> {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  const model = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile';

  if (apiKey) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: `Parse: "${rawInput}"` },
          ],
          temperature: 0,
          max_tokens: 512,
          response_format: { type: 'json_object' },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return normalizeIntent(parsed);
        }
      }
      console.warn(`[Ustad G] Groq returned ${res.status}, falling back to deterministic parser`);
    } catch (e) {
      console.warn(`[Ustad G] Groq failed: ${(e as Error).message}, using fallback`);
    }
  }

  // Fallback: deterministic parser
  return deterministicParse(rawInput);
}

function normalizeIntent(raw: Record<string, unknown>): ParsedIntent {
  return {
    serviceType: (raw.serviceType as string) || null,
    locationText: (raw.locationText as string) || null,
    city: (raw.city as string) || 'Lahore',
    area: (raw.area as string) || null,
    requestedDate: (raw.requestedDate as string) || null,
    requestedTime: (raw.requestedTime as string) || null,
    normalizedSlot: (raw.normalizedSlot as string) || null,
    language: (['en', 'ur', 'roman_urdu'].includes(raw.language as string)
      ? raw.language as 'en' | 'ur' | 'roman_urdu'
      : 'en'),
    urgency: (['low', 'medium', 'high', 'asap'].includes(raw.urgency as string)
      ? raw.urgency as 'low' | 'medium' | 'high' | 'asap'
      : 'medium'),
    missingFields: Array.isArray(raw.missingFields) ? raw.missingFields as string[] : [],
  };
}

function deterministicParse(input: string): ParsedIntent {
  const lower = input.toLowerCase();
  let serviceType: string | null = null;
  const svcMap: Record<string, string> = {
    ac: 'AC Technician', electrician: 'Electrician', bijli: 'Electrician',
    plumber: 'Plumber', nalkay: 'Plumber', tutor: 'Tutor', teacher: 'Tutor',
    beautician: 'Beautician', parlour: 'Beautician', cleaner: 'Cleaner',
    safai: 'Cleaner', carpenter: 'Carpenter', mistri: 'Carpenter',
    mechanic: 'Mechanic', gaari: 'Mechanic',
  };
  for (const [k, v] of Object.entries(svcMap)) {
    if (lower.includes(k)) { serviceType = v; break; }
  }

  let area: string | null = null;
  if (lower.includes('gulberg')) area = 'Gulberg';
  else if (lower.includes('johar')) area = 'Johar Town';
  else if (lower.includes('dha')) area = 'DHA Phase 5';
  else if (lower.includes('model')) area = 'Model Town';
  else if (lower.includes('faisal')) area = 'Faisal Town';
  else if (lower.includes('samanabad')) area = 'Samanabad';
  else if (lower.includes('iqbal')) area = 'Iqbal Town';
  else if (lower.includes('bahria')) area = 'Bahria Town';
  else if (lower.includes('shadman')) area = 'Shadman';

  let requestedTime: string | null = null;
  if (lower.includes('subah') || lower.includes('morning')) requestedTime = 'morning';
  if (lower.includes('dopahar') || lower.includes('afternoon')) requestedTime = 'afternoon';
  if (lower.includes('shaam') || lower.includes('evening')) requestedTime = 'evening';

  let requestedDate: string | null = null;
  if (lower.includes('kal') || lower.includes('tomorrow')) requestedDate = 'tomorrow';
  if (lower.includes('aaj') || lower.includes('today')) requestedDate = 'today';

  let language: 'en' | 'ur' | 'roman_urdu' = 'en';
  if (/[\u0600-\u06FF]/.test(input)) language = 'ur';
  else if (lower.includes('mujhe') || lower.includes('chahiye') || lower.includes('kal')) language = 'roman_urdu';

  const missingFields: string[] = [];
  if (!serviceType) missingFields.push('serviceType');
  if (!area) missingFields.push('location');
  if (!requestedTime && !requestedDate) missingFields.push('time');

  return {
    serviceType, locationText: area, city: 'Lahore', area,
    requestedDate, requestedTime, normalizedSlot: requestedTime,
    language, urgency: lower.includes('fori') || lower.includes('abhi') ? 'asap' : 'medium',
    missingFields,
  };
}
