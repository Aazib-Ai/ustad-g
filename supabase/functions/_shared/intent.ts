/**
 * _shared/intent.ts — Intent parsing via Groq LLM with deterministic fallback
 *
 * Fully dynamic location extraction — no hardcoded city/area lists.
 * Location resolution is handled by the geocoder (Google Maps API).
 */

export interface ParsedIntent {
  serviceType: string | null;
  locationText: string | null;
  city: string | null;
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
- locationText: The FULL raw location text exactly as user said it (any city, area, colony, sector, town, mohalla, street, etc.) or null. Do NOT limit to specific cities. Extract whatever location the user mentions.
- city: Detected city name from the location text, or null if unclear
- area: Specific area/sector/colony/town within the city, or null
- requestedDate: Date reference ("today", "tomorrow", "2026-05-18") or null
- requestedTime: Time preference ("morning", "afternoon", "evening", "9:00 AM") or null
- normalizedSlot: One of ["early_morning","morning","afternoon","evening","night"] or null
- language: "en" | "ur" | "roman_urdu"
- urgency: "low" | "medium" | "high" | "asap"
- missingFields: Array of field names that could not be determined

IMPORTANT location rules:
- Extract ANY location the user mentions — do not limit to a predefined list
- If user says a city name (Lahore, Sargodha, Karachi, etc.), set it as "city"
- If user says an area (Gulberg, DHA, Bahria Town, G-13, Muhammadi Colony, etc.), set it as "area"
- If user says both (e.g. "Gulberg Lahore"), set area="Gulberg" and city="Lahore"
- If only a city is mentioned with no specific area, set area=null and city to the city name
- locationText should always contain the FULL location as user said it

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
    city: (raw.city as string) || null,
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

/**
 * Deterministic fallback parser — extracts location text dynamically
 * without relying on hardcoded city/area lists.
 * Location resolution is fully handled by Google Maps geocoder.
 */
function deterministicParse(input: string): ParsedIntent {
  const lower = input.toLowerCase();

  // ── Service detection ──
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

  // ── Dynamic location extraction (NO hardcoded lists) ──
  let locationText: string | null = null;

  // Pattern 1: "in/near/at <location>" (English)
  const enLocMatch = input.match(/\b(?:in|near|at|around|from)\s+(.+?)(?:\s+(?:for|tomorrow|today|morning|evening|afternoon|please|asap)|\s*[.!?]|$)/i);
  if (enLocMatch?.[1]) {
    const loc = enLocMatch[1].trim();
    // Filter: don't treat service keywords as locations
    const svcWords = ['ac', 'electrician', 'plumber', 'tutor', 'beautician', 'cleaner', 'carpenter', 'mechanic', 'technician', 'service'];
    if (loc.length > 1 && !svcWords.some(w => loc.toLowerCase() === w)) {
      locationText = loc;
    }
  }

  // Pattern 2: "<location> mein/me/mai" (Roman Urdu - location comes BEFORE "mein")
  if (!locationText) {
    const urLocMatch = input.match(/(.+?)\s+(?:mein|mai|me)\b/i);
    if (urLocMatch?.[1]) {
      // Take only the last 1-3 words before "mein" as the location
      const words = urLocMatch[1].trim().split(/\s+/);
      const locWords = words.slice(-3).filter(w => {
        const lw = w.toLowerCase();
        return !['mujhe', 'chahiye', 'chahie', 'kal', 'aaj', 'subah', 'shaam', 'dopahar',
                 'ac', 'electrician', 'plumber', 'technician', 'cleaner', 'carpenter',
                 'mechanic', 'tutor', 'beautician', 'ek', 'aik', 'koi', 'hum', 'mein',
                 'i', 'want', 'need', 'an', 'a', 'the', 'find', 'book'].includes(lw);
      });
      if (locWords.length > 0) {
        locationText = locWords.join(' ');
      }
    }
  }

  // Pattern 3: Sector patterns like G-13, F-10, I-8
  if (!locationText) {
    const sectorMatch = input.match(/\b([A-Za-z]-\d{1,2})\b/);
    if (sectorMatch) {
      locationText = sectorMatch[1].toUpperCase();
    }
  }

  // ── Time detection ──
  let requestedTime: string | null = null;
  if (lower.includes('subah') || lower.includes('morning')) requestedTime = 'morning';
  if (lower.includes('dopahar') || lower.includes('afternoon')) requestedTime = 'afternoon';
  if (lower.includes('shaam') || lower.includes('evening')) requestedTime = 'evening';

  // ── Date detection ──
  let requestedDate: string | null = null;
  if (lower.includes('kal') || lower.includes('tomorrow')) requestedDate = 'tomorrow';
  if (lower.includes('aaj') || lower.includes('today')) requestedDate = 'today';

  // ── Language detection ──
  let language: 'en' | 'ur' | 'roman_urdu' = 'en';
  if (/[\u0600-\u06FF]/.test(input)) language = 'ur';
  else if (lower.includes('mujhe') || lower.includes('chahiye') || lower.includes('kal') || lower.includes('mein')) language = 'roman_urdu';

  // ── Missing fields ──
  const missingFields: string[] = [];
  if (!serviceType) missingFields.push('serviceType');
  if (!locationText) missingFields.push('location');
  if (!requestedTime && !requestedDate) missingFields.push('time');

  return {
    serviceType,
    locationText,
    city: null, // Let geocoder determine the city from locationText
    area: locationText, // Pass raw location to geocoder
    requestedDate,
    requestedTime,
    normalizedSlot: requestedTime,
    language,
    urgency: lower.includes('fori') || lower.includes('abhi') ? 'asap' : 'medium',
    missingFields,
  };
}
