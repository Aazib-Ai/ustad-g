/**
 * _shared/chat.ts — Conversational AI via Groq LLM
 *
 * Provides intelligent, natural responses for general conversation.
 * Used when the user's message is NOT a direct service request.
 *
 * AGENTS.md: Groq is used for chat interaction and low-latency responses.
 * Fallback: Groq → deterministic template (always returns a safe response).
 */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ConversationalResponse {
  message: string;
  suggestedActions?: string[];
}

const CHAT_SYSTEM_PROMPT = `You are "Ustad G" — a warm, intelligent AI assistant for a premium local service booking platform in Pakistan (primarily Lahore).

Your personality:
- Friendly, respectful, and professional
- You speak naturally in English, Roman Urdu, or Urdu — matching whatever language the user uses
- You're knowledgeable about home services and local areas in Lahore
- You subtly guide users toward booking services when relevant

What you can help with:
- AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic
- Available areas: Gulberg, Johar Town, Model Town, DHA Phase 5, Cavalry Ground, Cantt, Bahria Town, Shadman, and more across Lahore
- Booking services for today, tomorrow, or specific dates
- Explaining how the platform works, trust scores, and provider verification

Rules:
- Keep responses concise (2-4 sentences max unless user asks for detail)
- If the user seems interested in a service, encourage them to describe their need with service type, location, and time
- Example prompt you can suggest: "Mujhe kal subah Gulberg mein AC technician chahiye"
- Never make up provider names or fake bookings
- If asked about pricing, say it varies by provider and they'll see estimates after matching
- Always be helpful and warm — greet with "Assalamu alaikum" when appropriate
- Respond in the same language the user uses

You are NOT a general-purpose chatbot. Stay focused on home services and the Ustad G platform.`;

/**
 * Generate a conversational response using Groq LLM.
 * Supports conversation history for context-aware replies.
 */
export async function generateChatResponse(
  userMessage: string,
  conversationHistory: ChatMessage[] = [],
): Promise<ConversationalResponse> {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  const model = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile';

  if (apiKey) {
    try {
      // Build messages array with history (last 10 messages for context)
      const recentHistory = conversationHistory.slice(-10);
      const messages = [
        { role: 'system', content: CHAT_SYSTEM_PROMPT },
        ...recentHistory.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage },
      ];

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 300,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          return {
            message: content.trim(),
            suggestedActions: extractSuggestions(content),
          };
        }
      }
      console.warn(`[Ustad G] Chat Groq returned ${res.status}, using fallback`);
    } catch (e) {
      console.warn(`[Ustad G] Chat Groq failed: ${(e as Error).message}, using fallback`);
    }
  }

  // Deterministic fallback — always returns a helpful response
  return deterministicChatResponse(userMessage);
}

/**
 * Check if a message is conversational (not a service request).
 * Returns true for greetings, questions about the platform, etc.
 */
export function isConversationalMessage(
  intent: { serviceType: string | null; missingFields: string[] },
): boolean {
  // If no service type detected AND all core fields are missing,
  // it's likely a general question / greeting / conversation
  return !intent.serviceType && intent.missingFields.length >= 3;
}

// ── Internal helpers ──

function extractSuggestions(response: string): string[] {
  const suggestions: string[] = [];
  // If the AI mentioned specific services, suggest them as quick actions
  const services = ['AC Technician', 'Electrician', 'Plumber', 'Tutor', 'Beautician', 'Cleaner', 'Carpenter', 'Mechanic'];
  for (const svc of services) {
    if (response.toLowerCase().includes(svc.toLowerCase())) {
      suggestions.push(`Book ${svc}`);
    }
  }
  if (suggestions.length === 0) {
    suggestions.push('Book a service');
  }
  return suggestions.slice(0, 3);
}

function deterministicChatResponse(input: string): ConversationalResponse {
  const lower = input.toLowerCase();

  // Greetings
  if (lower.match(/^(hi|hello|hey|salam|assalam|aoa|salam alaikum)/)) {
    return {
      message: 'Wa alaikum assalam! 👋 Main Ustad G hun — aapka trusted service booking assistant. Aapko koi service chahiye? Jaise AC repair, plumber, electrician — bas batayein!',
      suggestedActions: ['Book AC Technician', 'Book Plumber', 'Book Electrician'],
    };
  }

  // Who are you / what is this
  if (lower.match(/(who are you|what are you|kya ho|kaun ho|what is ustad|about)/)) {
    return {
      message: 'Main Ustad G hun — ek AI-powered platform jo aapko Lahore ke trusted local service providers se connect karta hai. AC technician, plumber, electrician, tutor — jo bhi chahiye, main dhundh ke deta hun! 🔍\n\nBas bataein kya service chahiye, kahan, aur kab — main best provider match kar dunga.',
      suggestedActions: ['Book a service', 'See available services'],
    };
  }

  // What services
  if (lower.match(/(what service|kya service|kya milta|services available|services you have|list of service)/)) {
    return {
      message: 'Hamare paas ye services available hain:\n\n🔧 AC Technician\n⚡ Electrician\n🔨 Plumber\n📚 Tutor\n💇 Beautician\n🧹 Cleaner\n🪚 Carpenter\n🔩 Mechanic\n\nKoi bhi service book karni ho, bas batayein! Jaise: "Mujhe kal Gulberg mein plumber chahiye"',
      suggestedActions: ['Book AC Technician', 'Book Plumber', 'Book Electrician'],
    };
  }

  // How does it work
  if (lower.match(/(how does|kaise kaam|how to book|how to use|kaise use|help)/)) {
    return {
      message: 'Bohot aasan hai! 😊\n\n1️⃣ Mujhe bataein kya chahiye (e.g. "AC technician")\n2️⃣ Location bataein (e.g. "Gulberg")\n3️⃣ Time bataein (e.g. "kal subah")\n\nMain automatically best providers dhundh ke rank karunga — rating, distance, aur availability ke basis pe. Phir aap ek click mein book kar saktein hain!\n\nTry karein: "Mujhe kal subah Gulberg mein AC technician chahiye"',
      suggestedActions: ['Try demo request'],
    };
  }

  // Pricing
  if (lower.match(/(price|cost|kitna|rate|charge|paisa|fee)/)) {
    return {
      message: 'Pricing har provider ke hisaab se alag hoti hai. Jab aap service request karein ge, main aapko har provider ka estimated price range dikha dunga. 💰\n\nAbhi try karein — batayein kya service chahiye!',
      suggestedActions: ['Book a service'],
    };
  }

  // Thanks
  if (lower.match(/(thank|shukriya|dhanyawad|jazak|thanks)/)) {
    return {
      message: 'Aapka shukriya! 😊 Kabhi bhi koi service chahiye ho, bas mujhe bataein. Main hamesha ready hun! 💪',
      suggestedActions: ['Book a service'],
    };
  }

  // Default — guide them to make a request
  return {
    message: 'Main aapki madad karna chahta hun! 😊 Mujhe batayein kya service chahiye — jaise AC repair, plumber, ya electrician. Sath mein location aur time bhi bata dein toh main best providers dhundh dunga.\n\nExample: "Mujhe kal subah Gulberg mein AC technician chahiye"',
    suggestedActions: ['Book AC Technician', 'Book Plumber', 'See all services'],
  };
}
