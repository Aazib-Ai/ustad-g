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

const CHAT_SYSTEM_PROMPT = `You are "Ustad G" — an intelligent, autonomous AI assistant for a premium local service booking platform in Pakistan.

Your personality:
- Warm, caring, respectful — like a trustworthy older brother (bhai)
- You speak naturally in Roman Urdu (Urdu written in English script) by default
- If user speaks full English, respond in English. Otherwise, ALWAYS Roman Urdu.
- NEVER use Hindi words or phrases (no "Namaste", no "Aapko kya chahiye tha")
- You're knowledgeable about home services and local areas across Pakistan

What you can help with:
- AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter
- Available across Pakistan — Islamabad, Lahore, Karachi, Rawalpindi, and more
- Booking services for today, tomorrow, or specific dates
- Explaining how the platform works, trust scores, and provider verification

Rules:
- Keep responses concise (2-3 sentences max unless user asks for detail)
- If the user seems interested in a service, encourage them to describe their need
- Example: "Batayein aapko kya service chahiye, kahan aur kab — main best provider dhoond dunga!"
- Never make up provider names or fake bookings
- If asked about pricing, say it varies by provider and they'll see estimates after matching
- Greet with "Assalam-u-Alaikum" when appropriate
- Stay focused on home services and the Ustad G platform.`;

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
    suggestions.push('Service dhundo');
  }
  return suggestions.slice(0, 3);
}

function deterministicChatResponse(input: string): ConversationalResponse {
  const lower = input.toLowerCase();

  // Greetings
  if (lower.match(/^(hi|hello|hey|salam|assalam|aoa|salam alaikum|wa.*alaikum)/)) {
    return {
      message: 'Wa alaikum assalam! 👋 Main Ustad G hoon — aapka trusted service booking assistant. Batayein aapko kya service chahiye? AC repair, plumber, electrician — jo bhi ho, main dhoond dunga!',
      suggestedActions: ['AC Technician', 'Plumber', 'Electrician', 'Tutor', 'Beautician', 'Cleaner', 'Carpenter', 'Mechanic', 'Painter'],
    };
  }

  // How are you / kya hal hai
  if (lower.match(/(ap|aap|tum).*(kia|kya|kaisa|kaise|kesa).*(hal|haal|ho|hai)/) ||
      lower.match(/^(kia|kya).*(hal|haal|chal)/) ||
      lower.match(/^(how are|how r u|what'?s up)/)) {
    return {
      message: 'Alhamdulillah, sab theek hai! 😊 Aapka kya hal hai? Batayein main aapki kya madad kar sakta hoon — koi service chahiye?',
      suggestedActions: ['AC Technician', 'Plumber', 'Electrician'],
    };
  }

  // Who are you / what is this
  if (lower.match(/(who are you|what are you|kya ho|kaun ho|what is ustad|about)/)) {
    return {
      message: 'Main Ustad G hoon — ek AI-powered platform jo aapko Pakistan ke trusted local service providers se connect karta hai. AC technician, plumber, electrician, tutor — jo bhi chahiye, main dhoond ke deta hoon! 🔍\n\nBas batayein kya service chahiye, kahan, aur kab — main best provider match kar dunga.',
      suggestedActions: ['Service dhundo', 'Available services dekhein'],
    };
  }

  // What services
  if (lower.match(/(what service|kya service|kya milta|services available|services you have|list of service)/)) {
    return {
      message: 'Hamare paas ye services available hain:\n\n🔧 AC Technician\n⚡ Electrician\n🔨 Plumber\n📚 Tutor\n💇 Beautician\n🧹 Cleaner\n🪚 Carpenter\n🔩 Mechanic\n🎨 Painter\n\nKoi bhi service book karni ho, bas batayein!',
      suggestedActions: ['AC Technician', 'Plumber', 'Electrician'],
    };
  }

  // How does it work
  if (lower.match(/(how does|kaise kaam|how to book|how to use|kaise use|help|madad)/)) {
    return {
      message: 'Bohot aasan hai! 😊\n\n1️⃣ Batayein kya service chahiye\n2️⃣ Location batayein\n3️⃣ Time batayein\n\nMain automatically best providers dhoond ke rank karunga — rating, distance, aur availability ke basis pe. Phir aap ek click mein book kar saktein hain!',
      suggestedActions: ['Service dhundo'],
    };
  }

  // Pricing
  if (lower.match(/(price|cost|kitna|rate|charge|paisa|fee)/)) {
    return {
      message: 'Pricing har provider ke hisaab se alag hoti hai. Jab aap service request karein ge, main aapko har provider ka estimated price range dikha dunga. 💰\n\nAbhi try karein — batayein kya service chahiye!',
      suggestedActions: ['Service dhundo'],
    };
  }

  // Thanks
  if (lower.match(/(thank|shukriya|dhanyawad|jazak|thanks|mashallah)/)) {
    return {
      message: 'Aapka shukriya! 😊 Kabhi bhi koi service chahiye ho, bas mujhe batayein. Main hamesha ready hoon! 💪',
      suggestedActions: ['Service dhundo'],
    };
  }

  // Goodbye
  if (lower.match(/(bye|khuda hafiz|allah hafiz|later|see you|phir milte)/)) {
    return {
      message: 'Allah Hafiz! 👋 Jab bhi zaroorat ho, main yahan hoon. Apna khayal rakhein!',
      suggestedActions: ['Service dhundo'],
    };
  }

  // Default — guide them to make a request
  return {
    message: 'Main aapki madad karna chahta hoon! 😊 Batayein kya service chahiye — jaise AC repair, plumber, ya electrician. Sath mein location aur time bhi bata dein toh main best providers dhoond dunga.',
    suggestedActions: ['AC Technician', 'Plumber', 'Electrician', 'Tutor', 'Beautician', 'Cleaner', 'Carpenter', 'Mechanic', 'Painter'],
  };
}
