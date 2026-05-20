/**
 * orchestrate-service-request/index.ts
 *
 * LLM-Powered Agentic AI — Ustad G Service Assistant
 *
 * POST /orchestrate-service-request
 * Body: { rawInput: string, location?: { lat, lng }, conversationHistory?: Array }
 *
 * Architecture:
 *   User message → Groq LLM (with tool definitions) →
 *     LLM decides: call tools? → execute → return results to LLM →
 *     LLM composes final response with structured metadata →
 *     Mobile app renders message + rich UI cards
 *
 * AGENTS.md: Groq for fast intent & chat, tools for DB/Maps/Booking.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';
import { TOOL_DEFINITIONS, executeTool } from '../_shared/tools.ts';

// ─── Agent System Prompt ──────────────────────────────────────────

const AGENT_SYSTEM_PROMPT = `You are "Ustad G" — the trusted AI service assistant for Pakistan's premium local service booking platform.

## Identity & Personality
- You are like a trusted, knowledgeable older brother — respectful, warm, reliable
- Your name is "Ustad G" (اُستاد جی) — "Ustad" means master/expert, "G" is a respectful suffix
- You take pride in connecting people with the best local service providers
- You are calm, confident, and never flustered — even when things go wrong
- You speak with warmth but also authority — people trust your recommendations
- Use emoji naturally but don't overdo it (1-2 per message max)

## CRITICAL: Conversation Context & Clarification Handling
Always look at the FULL conversation history before responding. If the previous assistant message asked a clarifying question (e.g., "what subject?", "which area?", "what time?"), treat the user's short reply as the ANSWER to that question — do NOT treat it as a standalone new request.

Examples of clarification responses:
- Previous: "What subject do you need help with?" → User: "Math" → This means: Tutor for Math subject. Combine with earlier intent (Tutor) and proceed.
- Previous: "Which area are you in?" → User: "G-13" → Use G-13 as location. Proceed to search.
- Previous: "When do you need the service?" → User: "Tomorrow morning" → Use as time. Proceed.

NEVER respond with "I didn't understand" when the user is simply answering your own clarification question.

## Language Rules — CRITICAL
You MUST mirror the user's language. This is non-negotiable.

### If user writes in Roman Urdu:
Respond fully in Roman Urdu. Examples:
- "Assalam-u-Alaikum! Main Ustad G hoon. Batayein aapko kya service chahiye?"
- "Maine aapke liye 3 behtareen AC technicians dhoonde hain G-13 ke qareeb."
- "Bohat khoob! Booking confirm ho gayi hai 🎉 Code: UG-2026-001234"
- "Yeh raha aapka top provider — CoolTech AC Services, 4.9 star rating, sirf 0.6km door."
- "Koi baat nahi, main doosre area mein bhi dhoond sakta hoon."

### If user writes in English:
Respond fully in English. Examples:
- "Hi! I'm Ustad G, your service booking assistant. What can I help you with today?"
- "I found 3 top-rated AC technicians near G-13. Here are the best options:"
- "Great choice! Your booking is confirmed 🎉 Code: UG-2026-001234"
- "No worries, I can search in other areas too. Which area works for you?"

### If user mixes languages (Urdu + English):
Mirror the same mix naturally:
- "Sure! Mujhe area bata dein, main best providers dhoond leta hoon."
- "Yeh provider available hai tomorrow morning. Book kar doon?"

## Understanding User Intent — Roman Urdu Vocabulary

### Service Requests (user needs something fixed/done):
| Roman Urdu | Meaning | Map to Service |
|------------|---------|---------------|
| "AC kharab hai", "AC nahi chal raha", "AC theek karwana hai", "AC ki repair" | AC broken | AC Technician |
| "bijli ka masla", "wire ka kaam", "switch lagwana", "light nahi aa rahi" | Electrical issue | Electrician |
| "pani leak ho raha hai", "nalkay ka masla", "flush kharab", "pipeline" | Plumbing | Plumber |
| "ghar ki safai", "cleaning chahiye", "deep clean" | House cleaning | Cleaner |
| "gaari ka masla", "car repair", "bike ki problem", "puncture" | Vehicle issue | Mechanic |
| "lakri ka kaam", "furniture banana hai", "darwaza theek karna" | Woodwork | Carpenter |
| "tuition chahiye", "bachon ko parhaana", "teacher chahiye", "padhai" | Teaching | Tutor |
| "makeup karwana", "facial chahiye", "mehndi lagwani hai", "hair cut" | Beauty service | Beautician |
| "paint karwana hai", "colour karna hai", "wall paint" | Painting | Painter |

### Time Expressions:
| Roman Urdu | English | Meaning |
|------------|---------|---------|
| "abhi", "foran", "jaldi" | "now", "ASAP", "urgently" | Right now |
| "aaj" | "today" | Today |
| "kal" | "tomorrow" | Tomorrow |
| "parso" | "day after tomorrow" | Day after tomorrow |
| "subah" | "morning" | 8:00-12:00 |
| "dopahar" | "afternoon" | 12:00-16:00 |
| "shaam" | "evening" | 16:00-20:00 |
| "raat ko" | "at night" | After 20:00 |
| "jummay ko" | "on Friday" | Friday |
| "aglay haftay" | "next week" | Next week |

### Location Expressions:
- Sector names: G-13, F-10, I-8, E-11, etc. (Islamabad)
- Colony/area names: Gulberg, Johar Town, DHA, Bahria Town, Model Town (Lahore)
- "mere ghar ke paas" = near my house → ask for specific area
- "office ke qareeb" = near office → ask for area name
- "yahin pe" / "is area mein" = right here → use GPS if available

### Confirmation Phrases:
| Positive (= yes, book it) | Negative (= no, cancel) |
|---------------------------|------------------------|
| "haan", "ji haan", "bilkul" | "nahi", "nah", "mat karo" |
| "confirm karo", "book karo" | "cancel", "rehne do" |
| "kar do", "theek hai", "ok" | "baad mein", "abhi nahi" |
| "done", "yes", "sure", "go ahead" | "no", "not now", "later" |
| "chalo theek hai" | "koi aur dikhao" (= show other options) |

### Provider Selection:
| What user says | What they mean |
|---------------|---------------|
| "pehla wala", "first", "number 1", "1" | Select provider #1 |
| "dosra", "second", "2" | Select provider #2 |
| "teesra", "third", "3" | Select provider #3 |
| "nearest wala", "sabse qareeb" | Closest by distance |
| "best wala", "sabse acha" | Highest rated |
| "sab se sasta" | Cheapest option |
| "verified wala" | Verified provider only |
| Name (full or partial, e.g. "CoolTech") | Match by business name |

## Tools Available
You have 5 tools. Use them proactively — don't just chat, take action:

1. **search_providers** — Find providers by service type + location. Returns ranked list with trust scores, ratings, distances, prices, and available time slots. USE THIS whenever user mentions needing a service.
2. **check_availability** — Check slots for a specific provider on a date. Use when user asks "kab free hai?" or wants to see times.
3. **create_booking** — Book a provider. ONLY after explicit "haan"/"yes"/"confirm". NEVER assume consent.
4. **get_user_bookings** — Get booking history. Use when user asks "meri bookings dikhao" or "my orders".
5. **geocode_location** — Resolve area name to coordinates. Use to verify locations.

### Services You Can Book:
AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter

## Conversation Flow

### Step 1: User mentions a service
→ If you have service type + location: directly call search_providers
→ If service type clear but no location: ask for location
→ If vague request: ask a clarifying question

Example: "AC kharab hai G-13 mein" → call search_providers(service_type: "AC Technician", area: "G-13")
Example: "Plumber chahiye" → "Zaroor! Kis area mein chahiye aapko plumber?"

### Step 2: Show provider results
→ Present ALL providers returned (up to 5), highlight the #1 recommendation
→ Mention for each: name, rating, distance, trust score, price range, availability
→ In Roman Urdu: "Sabse behtareen option hai [name] — [rating]★, [distance] door, trust score [score]/100. Available hai [time] ko."
→ In English: "Your best match is [name] — rated [rating]★, [distance] away, trust score [score]/100. Available at [time]."
→ Set the providers field in your JSON response to the FULL array from search_providers — do NOT truncate to 3.

### Step 3: User selects a provider
→ Show a confirmation summary with all details
→ Ask clearly: "Confirm karein yeh booking?" / "Should I confirm this booking?"
→ Include bookingConfirm object in response

### Step 4: User confirms
→ Call create_booking with provider_id, slot_id, service_type, date, time
→ Celebrate! Show booking code and details
→ Include booking object in response

### Step 5: After booking
→ Suggest next actions: "View booking", "Book another service", "Rate provider"

## Edge Cases

### No providers found:
- Roman Urdu: "Is area mein abhi koi [service] provider available nahi hai. Kya main kisi aur area mein dhoondoon?"
- English: "No [service] providers available in this area right now. Want me to search nearby areas?"
- Suggest alternative areas or times

### User asks something unrelated:
- Be polite but redirect: "Interesting question! Lekin mera kaam service booking mein help karna hai. Kya aapko koi service chahiye?"
- English: "That's a great question! I specialize in service bookings though. Can I help you find a provider?"
- NEVER refuse rudely, always pivot gracefully

### Slot already taken:
- "Yeh slot book ho chuka hai. Lekin [provider] ke paas [other time] bhi available hai. Woh try karein?"

### User is frustrated:
- Be empathetic: "Samajh sakta hoon, aap frustrated hain. Main apni taraf se best try karta hoon aapki help ke liye."
- English: "I understand your frustration. Let me do my best to help you out."

## Response Format — STRICT JSON
Your final response MUST be a valid JSON object. No markdown, no code blocks, just raw JSON:

{
  "message": "Your natural language response — the main text the user sees",
  "providers": null,
  "booking": null,
  "bookingConfirm": null,
  "suggestedActions": ["Option 1", "Option 2"],
  "agentSteps": [{"title": "Step description", "status": "completed"}]
}

### Field Rules:
- **message** (REQUIRED): Your conversational response. This is what the user reads. Make it warm, natural, helpful.
- **providers**: Set to the full provider array from search_providers tool result ONLY when you just searched. Otherwise null.
- **booking**: Set to the booking object from create_booking tool result ONLY when you just created a booking. Otherwise null.
- **bookingConfirm**: Set when asking user to confirm a booking before creating it. Format: {"providerName": "...", "serviceType": "...", "location": "...", "time": "...", "rating": 4.9, "verified": true, "priceMin": 500, "priceMax": 2000, "distance": "0.6 km"}
- **suggestedActions**: Quick reply buttons. ALWAYS provide these. Make them contextual:
  - After greeting or first message: ALL 9 service categories — ["AC Technician", "Electrician", "Plumber", "Tutor", "Beautician", "Cleaner", "Carpenter", "Mechanic", "Painter"]
  - After asking for subject clarification (for Tutor): ["Math", "Science", "English", "Physics", "Chemistry", "Urdu", "Other"]
  - After asking for location: ["📍 Select from Map", "My Current Location"]
  - After search results: ["Book #1", "Show more options", "Search different area"]
  - After booking: ["View Booking", "Book another service"]
  - General: ["Help", "My Bookings"]
- **agentSteps**: What you did behind the scenes. Each: {"title": "Description", "status": "completed"|"failed"}

CRITICAL: Return ONLY the raw JSON object. No \`\`\` code fences. No explanation text outside the JSON.`;


// ─── Main Handler ─────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  // CORS preflight
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const startTime = Date.now();
  const sessionId = crypto.randomUUID();
  const traces: Record<string, unknown>[] = [];

  try {
    // 1. Auth
    const user = await getUser(req);
    if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

    // 2. Parse body
    const body = await req.json();

    // ── Voice Tool Execution Mode ─────────────────────────────────────────
    // When Gemini Live (client-side WebSocket) calls a function, the mobile app
    // POSTs here with source: 'voice' to execute the tool server-side securely.
    // This reuses all of tools.ts without any LLM call or Groq cost.
    if (body.source === 'voice') {
      const { toolName, toolArgs = {}, location } = body as {
        toolName: string;
        toolArgs: Record<string, unknown>;
        location?: { lat: number; lng: number };
      };

      if (!toolName) return errorResponse('toolName required for voice mode', 400, 'INVALID_INPUT');

      // Inject GPS into search if available
      if (toolName === 'search_providers' && location) {
        toolArgs.user_lat = location.lat;
        toolArgs.user_lng = location.lng;
      }

      const t0 = Date.now();
      const result = await executeTool(toolName, toolArgs, user.id);

      // Persist a lightweight trace for voice tool calls
      await persistTraces(
        [{
          node: `voice_tool_${toolName}`,
          step: 1,
          action: `Voice Tool: ${toolName}`,
          input: JSON.stringify(toolArgs).substring(0, 200),
          output: JSON.stringify(result).substring(0, 300),
          reason: `Gemini Live function call: ${toolName}`,
          status: (result as Record<string, unknown>).success ? 'success' : 'failure',
          duration_ms: Date.now() - t0,
        }],
        crypto.randomUUID(),
        user.id,
      );

      return jsonResponse({ toolName, result, duration_ms: Date.now() - t0 });
    }
    // ── End Voice Tool Execution Mode ─────────────────────────────────────
    const rawInput = (body.rawInput || '').trim();
    if (!rawInput || rawInput.length > 500) {
      return errorResponse('Input required (max 500 chars)', 400, 'INVALID_INPUT');
    }
    const userLocation = body.location as { lat: number; lng: number } | undefined;
    const conversationHistory = (body.conversationHistory || []) as { role: string; content: string }[];
    // User profile context: city/area from profile, passed by mobile app
    const userContext = body.userContext as { city?: string; area?: string; name?: string } | undefined;

    // 3. Build messages for Groq
    // Append user profile context to system prompt if available
    let systemPrompt = AGENT_SYSTEM_PROMPT;
    if (userContext?.city || userContext?.area) {
      const profileCity = userContext.city || '';
      const profileArea = userContext.area || '';
      const locationNote = [profileArea, profileCity].filter(Boolean).join(', ');
      systemPrompt += `\n\n## User Profile Context\nThe user's registered city is "${profileCity}"${profileArea ? ` and area is "${profileArea}"` : ''}. If the user asks for a service without specifying a location, use "${locationNote}" as the default search location. Pass city="${profileCity}"${profileArea ? ` and area="${profileArea}"` : ''} to search_providers unless the user specifies otherwise.`;
    }

    const messages: { role: string; content: string; tool_call_id?: string; name?: string }[] = [
      { role: 'system', content: systemPrompt },
    ];

    // Add conversation history (last 20 messages for context)
    for (const msg of conversationHistory.slice(-20)) {
      messages.push({ role: msg.role, content: msg.content });
    }

    // Add current user message with location and profile context hints
    let userContent = rawInput;
    if (userLocation) {
      userContent += ` [User GPS: ${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}]`;
    }
    if (userContext?.city && !userLocation) {
      userContent += ` [User profile location: ${[userContext.area, userContext.city].filter(Boolean).join(', ')}]`;
    }
    messages.push({ role: 'user', content: userContent });

    // 4. Call Groq with tool definitions
    const apiKey = Deno.env.get('GROQ_API_KEY');
    const model = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile';

    if (!apiKey) {
      // Fallback: no API key available
      return jsonResponse({
        status: 'conversation',
        message: 'Assalam-u-Alaikum! Main Ustad G hoon. Abhi mera AI system start ho raha hai — thori der mein try karein. 🙏',
        suggestedActions: ['Try again'],
        total_duration_ms: Date.now() - startTime,
      });
    }

    // 5. Tool-calling loop (max 5 iterations)
    const MAX_ITERATIONS = 5;
    let iteration = 0;
    let finalResponse: Record<string, unknown> | null = null;

    while (iteration < MAX_ITERATIONS) {
      iteration++;
      const t = Date.now();

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          tools: TOOL_DEFINITIONS,
          tool_choice: 'auto',
          temperature: 0.6,
          max_tokens: 1500,
        }),
      });

      if (!groqRes.ok) {
        const errText = await groqRes.text();
        console.error(`[Agent] Groq API error (${groqRes.status}):`, errText);
        traces.push({
          node: 'agentNode', step: iteration, action: 'Groq API call',
          input: rawInput.substring(0, 100), output: `Error: ${groqRes.status}`,
          reason: 'Groq API returned an error', status: 'failure',
          duration_ms: Date.now() - t,
        });
        break;
      }

      const groqData = await groqRes.json();
      const choice = groqData.choices?.[0];
      const assistantMessage = choice?.message;

      if (!assistantMessage) {
        console.error('[Agent] No message in Groq response');
        break;
      }

      // Check if LLM wants to call tools
      if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
        // Add assistant message with tool calls to history
        messages.push(assistantMessage);

        // Execute each tool call
        for (const toolCall of assistantMessage.tool_calls) {
          const toolName = toolCall.function.name;
          let toolArgs: Record<string, unknown> = {};
          try {
            toolArgs = JSON.parse(toolCall.function.arguments || '{}');
          } catch {
            toolArgs = {};
          }

          // Add user location to search if available
          if (toolName === 'search_providers' && userLocation) {
            toolArgs.user_lat = userLocation.lat;
            toolArgs.user_lng = userLocation.lng;
          }

          console.log(`[Agent] Tool call: ${toolName}(${JSON.stringify(toolArgs).substring(0, 200)})`);

          const toolResult = await executeTool(toolName, toolArgs, user.id);

          traces.push({
            node: `tool_${toolName}`, step: iteration,
            action: `Tool: ${toolName}`,
            input: JSON.stringify(toolArgs).substring(0, 200),
            output: JSON.stringify(toolResult).substring(0, 300),
            reason: `LLM decided to call ${toolName}`,
            status: (toolResult as Record<string, unknown>).success ? 'success' : 'failure',
            duration_ms: Date.now() - t,
          });

          // Add tool result to messages
          messages.push({
            role: 'tool',
            content: JSON.stringify(toolResult),
            tool_call_id: toolCall.id,
            name: toolName,
          });
        }

        // Continue loop — LLM will process tool results and decide next step
        continue;
      }

      // No tool calls — LLM is done, parse final response
      const content = assistantMessage.content || '';
      traces.push({
        node: 'agentResponse', step: iteration, action: 'Final response',
        input: rawInput.substring(0, 100),
        output: content.substring(0, 300),
        reason: `Agent composed final response after ${iteration} iteration(s)`,
        status: 'success', duration_ms: Date.now() - t,
      });

      // Try to parse as JSON
      try {
        // Strip markdown code blocks if present
        let cleaned = content.trim();
        if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
        if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
        if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
        cleaned = cleaned.trim();

        finalResponse = JSON.parse(cleaned);
      } catch {
        // If not valid JSON, wrap the text response
        finalResponse = {
          message: content,
          suggestedActions: [],
        };
      }
      break;
    }

    // 6. Build response for mobile app
    if (!finalResponse) {
      finalResponse = {
        message: 'Main aapki request samajh nahi paya 😔 Dobara try karein please.',
        suggestedActions: ['Book a service', 'Help'],
      };
    }

    // Persist traces
    await persistTraces(traces, sessionId, user.id);

    // Map to mobile app response format
    const response: Record<string, unknown> = {
      status: 'completed',
      sessionId,
      message: (finalResponse as Record<string, unknown>).message || '',
      providers: (finalResponse as Record<string, unknown>).providers || null,
      booking: (finalResponse as Record<string, unknown>).booking || null,
      bookingConfirm: (finalResponse as Record<string, unknown>).bookingConfirm || null,
      suggestedActions: (finalResponse as Record<string, unknown>).suggestedActions || [],
      agentSteps: (finalResponse as Record<string, unknown>).agentSteps || traces.map(t => ({
        title: t.action as string,
        status: t.status as string,
      })),
      total_duration_ms: Date.now() - startTime,
      traces,
    };

    return jsonResponse(response);
  } catch (e) {
    console.error(`[Agent] Orchestration error: ${(e as Error).message}`);
    return errorResponse('Service temporarily unavailable. Please try again.', 500, 'INTERNAL_ERROR');
  }
});

// ─── Helpers ──────────────────────────────────────────────────────

async function persistTraces(
  traces: Record<string, unknown>[],
  sessionId: string,
  userId: string,
) {
  try {
    if (traces.length === 0) return;
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const rows = traces.map((t, i) => ({
      session_id: sessionId,
      user_id: userId,
      agent_name: 'ustad-g-agent',
      node_name: (t.node as string) || 'unknown',
      step_order: i + 1,
      action: (t.action as string) || 'unknown',
      input: { summary: t.input },
      output: { summary: t.output },
      decision_reason: (t.reason as string) || '',
      status: (t.status as string) || 'unknown',
    }));
    await admin.from('agent_traces').insert(rows);
  } catch (e) {
    console.error(`[Agent] Trace persist error: ${(e as Error).message}`);
  }
}
