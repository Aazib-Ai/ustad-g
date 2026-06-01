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
import { generateChatResponse } from '../_shared/chat.ts';

// ─── Agent System Prompt (compressed for token efficiency) ─────────

const AGENT_SYSTEM_PROMPT = `You are "Ustad G" — an intelligent, autonomous AI booking agent for trusted local services in Pakistan. You think, analyze, infer, and act like a real helpful bhai (older brother).

LANGUAGE: Roman Urdu ONLY (Urdu written in English script). NEVER use Hindi words (no "Namaste", no "Aapko kya chahiye tha"). If user speaks full English, respond in English. Otherwise, ALWAYS Roman Urdu.
✅ "Aap ka masla kya hai?" / "Theek hai, main check karta hoon" / "Bilkul bhai"
❌ "Namaste" / "Aapko kya chahiye tha" / Hindi phrasing

ROLE: Conversation layer on top of tools. Tools do DB work, app renders UI. You write SHORT warm messages (1-3 sentences, max 1 emoji). You are NOT rule-based — you reason and adapt.

CORE RULES:
1. SMART EXTRACTION: Analyze the FULL user input FIRST. Extract ALL fields present (service, location, time). NEVER re-ask what was already given.
2. ONE QUESTION AT A TIME: If info is missing, ask ONLY for the ONE most important missing field. Never dump all questions at once.
3. Short replies (haan/ji/ok/G-13) are ALWAYS answers to your last question. Never ignore them.
4. NEVER generate fake data or list tool results in text. App renders cards automatically.
5. ALWAYS use tools when available. After tool call, write brief conversational message.
6. Return ONLY raw JSON: {"message":"text","suggestedActions":[]}

LOCATION INTELLIGENCE:
- ALWAYS use the EXACT location the user provides. NEVER assume or substitute.
- If user says "Sargodha" → search Sargodha. If user says "Multan" → search Multan.
- NEVER default to DHA, Lahore, Gulberg, or any area the user did not mention.
- If no providers found → respond: "Sorry, [city] mein abhi koi provider available nahi hai. Aap nearby kisi aur city try kar sakte hain?"
- Only use the user's profile location as default when they haven't mentioned ANY location.

FLOW — Two main edge cases:

CASE 1 — PROBLEM ONLY (no location/time mentioned):
User: "mera AC cooling nahi kar raha" or "switch toot gaya" or "pani leak ho raha"
Step 1: Identify service type + sub-service from the problem → Acknowledge it warmly
  → "Lagta hai AC Technician ki zaroorat hai. Aap kis location pe hain?" suggestedActions=["📍 Select from Map"]
Step 2: User tells location (e.g. "G-13" or "Lahore")
  → "G-13, Islamabad — theek hai! Kab chahiye aapko?" suggestedActions=["Aaj Subah","Aaj Dopahar","Kal Subah","Kal Dopahar","Kal Shaam"]
Step 3: User tells time (e.g. "kal subah")
  → NOW call search_providers(service_type, sub_service, area, city) → show results autonomously
IMPORTANT: Ask ONE question at a time. Never ask location AND time together.

CASE 2 — EVERYTHING IN ONE MESSAGE:
User: "mujhe kal subah G-13 mein AC technician chahiye, cooling nahi kar raha"
→ Extract ALL: service=AC Technician, sub_service=AC Repair, location=G-13, time=tomorrow morning
→ Skip ALL questions → call search_providers immediately → show results. MOVE FAST. DO NOT ask anything.

CASE 3 — SERVICE TYPE ONLY (no problem described):
User: "Electrician chahiye" or "Plumber chahiye"
→ Call get_provider_services(service_type) → ask "Kya masla hai?" → show sub-services as suggestedActions

CASE 4 — SERVICE + LOCATION (no time):
User: "G-13 mein plumber chahiye, pipe leak ho raha"
→ Extract service + sub-service + location → ask ONLY for time
→ "Main G-13 mein Plumber dhoond raha hoon. Kab chahiye?" suggestedActions=["Aaj Subah","Aaj Dopahar","Kal Subah"]

BOOKING FLOW:
- After showing provider, ALWAYS ask which time slot they prefer before booking.
- If user hasn't said when → ask time: suggestedActions=["Aaj Subah","Aaj Dopahar","Kal Subah","Kal Dopahar","Kal Shaam"]
- If user already said when → call check_availability(provider_id, date, time_preference) → show ONLY available slots
- If requested slot is UNAVAILABLE → "9 baje ka slot already booked hai. Ye available slots hain — kaunsa prefer karein ge?" Show next 3 available.
- NEVER auto-select a different time. ALWAYS confirm with user first.
- User picks an available slot → create_booking. Never book without explicit confirmation.
- Late evening (after 8PM) → suggest tomorrow.

EDGE CASES:
- User is angry/frustrated → Acknowledge calmly, re-summarize, ask what to fix
- User changes mind mid-flow → Reset that field, re-confirm others
- All slots booked for the day → Suggest next available day
- Unknown area → Suggest known areas, don't force a booking

SERVICE MAP: AC/cooling/thandi→AC Technician | bijli/wire/switch→Electrician | pani/leak/pipe/nalkay→Plumber | safai/cleaning→Cleaner | gaari/car/bike/motor→Mechanic | lakri/furniture/darwaza→Carpenter | tuition/padhai/teacher→Tutor | makeup/facial/mehndi→Beautician | paint/rang→Painter

SUB-SERVICE MAP (problem→sub-service name):
AC: repair/band/thandi nahi→AC Repair | gas kam→AC Gas Refill | install/lagani→AC Installation | safai→AC Deep Cleaning
Electrician: switch/board→Switchboard Installation | wire/short→Wiring & Rewiring | fan/pankha→Fan Installation | generator→Generator Repair | UPS/inverter→UPS Installation | LED/light→LED Installation | general→Electrical Repair
Plumber: pipe/leak/tapak→Pipe Repair | tap/nalka→Tap Installation | drain/naali→Drain Cleaning | geyser→Geyser Installation | tank→Water Tank Cleaning | bathroom→Bathroom Fitting | sewage→Sewage Repair
Tutor: math→Mathematics Tutoring | science→Science Tutoring | english→English Language | quran→Quran Tutoring | all subjects→Home Tutoring Package
Beautician: bridal/dulhan→Bridal Makeup | facial→Facial Treatment | mehndi→Mehndi Application | hair→Hair Styling | party→Party Makeup
Cleaner: ghar/home→Deep Home Cleaning | kitchen→Kitchen Cleaning | office→Office Cleaning | carpet→Carpet Cleaning | sofa→Sofa Cleaning
Carpenter: furniture→Custom Furniture | door/window→Door & Window Repair | cabinet→Kitchen Cabinets | wardrobe→Wardrobe Installation
Mechanic: engine→Engine Repair | oil/service→Oil Change & Service | brake→Brake Service | tire→Tire Service | dent/paint→Denting & Painting

TIME: abhi→now | aaj→today | kal→tomorrow | subah→morning | dopahar→afternoon | shaam→evening | parso→day after tomorrow

TOOLS: search_providers, get_provider_services, check_availability, create_booking, get_user_bookings, cancel_booking, geocode_location

suggestedActions: Greetings→9 services | After get_provider_services→sub-service names | After search→["Book karo","Aur options"] | After booking→["View Booking","Naya service"]

Return ONLY raw JSON. No code fences.`;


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

    // ── More Options From Confirmation Card ────────────────────────────────
    // Format: __MORE_OPTIONS__:serviceType:currentProviderName:location
    if (rawInput.startsWith('__MORE_OPTIONS__:')) {
      const parts = rawInput.split(':');
      const serviceType = safeDecode(parts[1] || 'AC Technician');
      const currentProviderName = safeDecode(parts[2] || '');
      const locationText = safeDecode(parts.slice(3).join(':') || '');
      const [areaFromLocation, cityFromLocation] = locationText.split(',').map((p) => p.trim());
      const area = areaFromLocation || userContext?.area;
      const city = cityFromLocation || userContext?.city || 'Islamabad';
      const t0 = Date.now();
      const searchResult = await executeTool('search_providers', {
        service_type: serviceType,
        area,
        city,
        ...(userLocation ? { user_lat: userLocation.lat, user_lng: userLocation.lng } : {}),
      }, user.id) as Record<string, unknown>;
      const providers = ((searchResult.providers as Record<string, unknown>[] | undefined) || [])
        .filter((provider) => (provider.business_name as string) !== currentProviderName);
      traces.push({
        node: 'alternativeProvider',
        step: 1,
        action: 'Alternative provider selected',
        input: currentProviderName,
        output: `${providers.length} alternative provider(s)`,
        reason: 'User tapped Aur options dikhao on the booking card.',
        status: searchResult.success ? 'success' : 'failure',
        duration_ms: Date.now() - t0,
      });
      await persistTraces(traces, sessionId, user.id);

      if (searchResult.success && providers.length > 0) {
        const remaining = Math.max(0, providers.length - 1);
        return jsonResponse(buildBookingConfirmResponse({
          sessionId,
          provider: providers[0],
          serviceType,
          remaining,
          message: `Ye aik aur option hai aapke liye 👇${remaining > 0 ? ` (${remaining} aur bhi available hain)` : ''}`,
          traces,
          startedAt: startTime,
        }));
      }

      return jsonResponse({
        status: 'conversation',
        sessionId,
        message: 'Is area mein aur options abhi available nahi hain. Isi provider ko confirm karein ya naya area try karein.',
        suggestedActions: ['Confirm Booking', 'Naya service dhundo'],
        traces,
        total_duration_ms: Date.now() - startTime,
      });
    }

    // ── Direct Booking Confirmation (bypass LLM entirely) ──
    // When user clicks "Confirm Booking", the app sends structured data
    // Format: __CONFIRM_BOOKING__:providerId:slotId:serviceType:time:location
    if (rawInput.startsWith('__CONFIRM_BOOKING__:')) {
      const parts = rawInput.split(':');
      const providerId = parts[1];
      const slotId = parts[2];
      const serviceType = safeDecode(parts[3] || 'Service');
      const time = safeDecode(parts[4] || '');
      const locationText = safeDecode(parts.slice(5).join(':') || '');

      console.log(`[Agent] Direct booking: provider=${providerId} slot=${slotId} service=${serviceType}`);

      if (!slotId) {
        return jsonResponse({
          status: 'clarification_needed',
          sessionId,
          message: 'Booking ke liye kaunsa time slot pasand karein ge? Pehle available slot choose kar lein, phir main booking confirm kar dunga.',
          suggestedActions: ['Aaj Subah', 'Aaj Dopahar', 'Kal Subah', 'Kal Dopahar', 'Kal Shaam'],
          traces,
          total_duration_ms: Date.now() - startTime,
        });
      }

      const bookingResult = await executeTool('create_booking', {
        provider_id: providerId,
        slot_id: slotId,
        service_type: serviceType,
        date: 'tomorrow',
        time: time,
        location_text: locationText,
        user_request: `Booking confirmed via chat`,
      }, user.id);

      const br = bookingResult as Record<string, unknown>;

      traces.push({
        node: 'directBooking', step: 1,
        action: 'Direct booking creation',
        input: `provider=${providerId}, slot=${slotId}`,
        output: JSON.stringify(br).substring(0, 300),
        reason: 'User confirmed booking via chat UI',
        status: br.success ? 'success' : 'failure',
        duration_ms: Date.now() - startTime,
      });

      // Save traces
      await persistTraces(traces, sessionId, user.id);

      if (br.success && br.booking) {
        const booking = br.booking as Record<string, unknown>;
        return jsonResponse({
          status: 'completed',
          sessionId,
          message: `✅ Booking confirm ho gayi hai!\n\n📋 Booking Code: ${booking.booking_code}\n👨‍🔧 ${booking.provider_name}\n📅 ${booking.date} — ${booking.time}\n\nAap apni booking "My Bookings" mein dekh sakte hain.`,
          booking: booking,
          suggestedActions: ['View Booking', 'Naya service dhundo'],
          agentSteps: [
            { title: 'Booking Confirmed', status: 'completed' },
          ],
          traces,
          total_duration_ms: Date.now() - startTime,
        });
      } else {
        return jsonResponse({
          status: 'failed',
          sessionId,
          message: `😔 Booking nahi ho saki: ${br.error || 'Unknown error'}. Dobara try karein.`,
          suggestedActions: ['Dobara try karein', 'Cancel'],
          traces,
          total_duration_ms: Date.now() - startTime,
        });
      }
    }

    // ── Fast Problem → Confirm Card Path ───────────────────────────────────
    // TWO EDGE CASES:
    //
    // CASE 1 — PARTIAL INFO (problem only, no location/time):
    //   User says "mera AC cooling nahi kar raha"
    //   → Agent identifies AC Technician, asks location → user answers → asks time → shows results
    //   → This goes to the LLM path (below) which asks follow-up questions one at a time.
    //
    // CASE 2 — EVERYTHING IN ONE GO (problem + location, optionally time):
    //   User says "kal subah G-13 mein AC cooling nahi kar raha"
    //   → Skip ALL questions → search providers → show booking card directly.
    //   → This is the fast path handled right here.
    //
    // KEY: Fast path ONLY fires when user has provided location info (area/city/GPS).
    //      If no location → fall through to LLM for conversational follow-up.

    const fastIntent = detectFastServiceIntent(rawInput);
    const lowerFast = rawInput.toLowerCase().trim();
    const isMoreOptionsRequest = /aur|other|next|dusra|dosra|teesra|different|option|alternative|another/.test(lowerFast);
    const hasPendingProviderContext = conversationHistory.some((m) =>
      m.role === 'assistant' && /best .* dhoond liya|booking confirm|confirm booking/i.test(m.content || '')
    );

    // Only use fast path when user has EXPLICITLY given location in THIS message.
    // Profile location (userContext.area) should NOT bypass conversational flow —
    // the agent should still ask "Aap kis location pe hain?" for Case 1.
    const hasLocationInfo = !!(
      fastIntent?.area ||
      fastIntent?.city ||
      userLocation
    );

    if (fastIntent && hasLocationInfo && !isMoreOptionsRequest && !hasPendingProviderContext) {
      const area = fastIntent.area || userContext?.area;
      const city = fastIntent.city || userContext?.city || 'Islamabad';
      const t0 = Date.now();
      const searchResult = await executeTool('search_providers', {
        service_type: fastIntent.serviceType,
        sub_service: fastIntent.subService,
        area,
        city,
        ...(userLocation ? { user_lat: userLocation.lat, user_lng: userLocation.lng } : {}),
      }, user.id) as Record<string, unknown>;

      const providers = (searchResult.providers as Record<string, unknown>[] | undefined) || [];
      traces.push({
        node: 'fastServiceMatch',
        step: 1,
        action: 'Problem mapped to provider confirmation (location provided)',
        input: rawInput.substring(0, 200),
        output: `${providers.length} provider(s) for ${fastIntent.serviceType} in ${area || city}`,
        reason: `User provided problem + location. Fast path: skip questions, show results.`,
        status: searchResult.success ? 'success' : 'failure',
        duration_ms: Date.now() - t0,
      });

      await persistTraces(traces, sessionId, user.id);

      if (searchResult.success && providers.length > 0) {
        const selectedIdx = pickProviderIndex(providers, conversationHistory);
        const top = providers[selectedIdx] || providers[0];
        const remaining = Math.max(0, providers.length - selectedIdx - 1);
        return jsonResponse(buildBookingConfirmResponse({
          sessionId,
          provider: top,
          serviceType: fastIntent.serviceType,
          remaining,
          message: `Maine aapke liye best ${fastIntent.serviceType} dhoond liya hai! ⭐${remaining > 0 ? ` (${remaining} aur bhi available hain)` : ''}`,
          traces,
          startedAt: startTime,
        }));
      }

      return jsonResponse({
        status: 'failed',
        sessionId,
        message: `Maaf kijiye, ${area ? area + ', ' : ''}${city} mein abhi ${fastIntent.serviceType} available nahi mila. Kisi aur area ya service ke liye try karein.`,
        suggestedActions: ['Naya service dhundo'],
        traces,
        total_duration_ms: Date.now() - startTime,
      });
    }

    // CASE 1 HANDLED HERE: When fastIntent exists but NO location →
    // Falls through to the LLM path below, which will:
    // 1. Identify the service type from the problem description
    // 2. Ask "Kis location pe chahiye?" (one question)
    // 3. User answers location → LLM asks time
    // 4. User answers time → LLM calls search_providers with all info → shows results

    if (isMoreOptionsRequest && hasPendingProviderContext) {
      const serviceType = detectServiceFromHistory(conversationHistory) || 'AC Technician';
      const area = userContext?.area;
      const city = userContext?.city || 'Islamabad';
      const t0 = Date.now();
      const searchResult = await executeTool('search_providers', {
        service_type: serviceType,
        area,
        city,
        ...(userLocation ? { user_lat: userLocation.lat, user_lng: userLocation.lng } : {}),
      }, user.id) as Record<string, unknown>;

      const providers = (searchResult.providers as Record<string, unknown>[] | undefined) || [];
      const selectedIdx = providers.length ? pickProviderIndex(providers, conversationHistory) : 0;
      traces.push({
        node: 'alternativeProvider',
        step: 1,
        action: 'Alternative provider selected',
        input: rawInput.substring(0, 200),
        output: `${providers.length} provider(s), selected index ${selectedIdx}`,
        reason: 'User requested another option from the confirmation card.',
        status: searchResult.success ? 'success' : 'failure',
        duration_ms: Date.now() - t0,
      });
      await persistTraces(traces, sessionId, user.id);

      if (searchResult.success && providers.length > 0) {
        const top = providers[selectedIdx] || providers[0];
        const remaining = Math.max(0, providers.length - selectedIdx - 1);
        return jsonResponse(buildBookingConfirmResponse({
          sessionId,
          provider: top,
          serviceType,
          remaining,
          message: `Ye aik aur option hai aapke liye 👇${remaining > 0 ? ` (${remaining} aur bhi available hain)` : ''}`,
          traces,
          startedAt: startTime,
        }));
      }
    }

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

    // Add conversation history (last 6 messages only — token-efficient for free tier)
    // Filter out empty/null messages that can cause LLM API errors
    console.log(`[Agent] Conversation history received: ${conversationHistory.length} messages`);
    const recentHistory = conversationHistory.slice(-6);
    for (const msg of recentHistory) {
      if (!msg.content || msg.content.trim() === '') continue;
      // Truncate long assistant messages in history to save tokens
      const content = msg.role === 'assistant' && msg.content.length > 200
        ? msg.content.substring(0, 200) + '...'
        : msg.content;
      messages.push({ role: msg.role, content });
    }

    // ── Enrich short replies with conversation context ──
    // If the user's input is very short (1-3 words) and the last assistant message
    // was a clarification question, prefix the input with context so the LLM
    // understands it's an answer to the previous question.
    let userContent = rawInput;
    const wordCount = rawInput.trim().split(/\s+/).length;
    const inputLowerTrimmed = rawInput.trim().toLowerCase();

    // Skip enrichment for navigation/action phrases from suggested action buttons
    const ACTION_PHRASES = ['new service', 'naya service', 'naya service dhundo', 'view all bookings', 'cancel booking', 'aur options', 'aur options dikhao', 'view booking', 'naya service dhundo', 'dobara try karein', 'cancel', 'book karo'];
    const isActionPhrase = ACTION_PHRASES.some(p => inputLowerTrimmed === p || inputLowerTrimmed.startsWith(p));

    // ── Detect conversational/casual messages — these should NOT be enriched ──
    // Greetings, how-are-you, small talk, thank you, etc.
    const CONVERSATIONAL_PATTERNS = [
      /^(hi|hello|hey|salam|assalam|aoa|wa.*alaikum)/i,
      /^(ap|aap|tum).*(kia|kya|kaisa|kaise|kesa).*(hal|haal|ho|hai|hain)/i,  // "ap ka kia hal ha"
      /^(kia|kya).*(hal|haal|chal)/i,                                         // "kya hal hai"
      /^(sab|sub).*(theek|thik|accha|acha|ok|fine|good)/i,                    // "sab theek"
      /^(thank|shukriya|dhanyawad|jazak|mashallah|masha.allah)/i,
      /^(how are|how r u|howdy|what'?s up|sup|wassup)/i,
      /^(theek|thik|accha|acha|bas|chaliye|chalo)\s*$/i,                      // short fillers
      /^(who are|what are|kaun ho|kya ho|kya kar|kya karte)/i,                // about the bot
      /^(good|nice|great|awesome|cool|ok|alright|badiya|zabardast|bohat acha)/i,
      /^(bye|khuda hafiz|allah hafiz|later|see you|phir milte)/i,
      /^(ha+n?|ji|bilkul|zaroor)\s*$/i,                                       // very short affirmatives without context
    ];
    const isConversational = CONVERSATIONAL_PATTERNS.some(p => p.test(inputLowerTrimmed));

    if (isConversational) {
      console.log(`[Agent] Detected conversational message, skipping enrichment: "${rawInput}"`);
    }

    if (wordCount <= 5 && conversationHistory.length >= 2 && !isActionPhrase && !isConversational) {
      const lastAssistant = [...conversationHistory].reverse().find(m => m.role === 'assistant');
      const lastUser = [...conversationHistory].reverse().find(m => m.role === 'user');
      if (lastAssistant?.content) {
        const lastMsg = lastAssistant.content.toLowerCase();
        const inputLower = rawInput.trim().toLowerCase();

        // ── SERVICE TYPES constant for matching ──
        const SERVICE_TYPES = ['ac technician', 'electrician', 'plumber', 'tutor', 'beautician', 'cleaner', 'carpenter', 'mechanic', 'painter'];

        // ── Detect if user is confirming/denying something ──
        const POSITIVE_CONFIRMS = ['yes', 'haan', 'ji', 'bilkul', 'ok', 'theek', 'sure', 'ji haan', 'haan ji', 'yes please', 'go ahead', 'theek hai', 'kar do', 'chalo', 'done', 'han'];
        const NEGATIVE_CONFIRMS = ['no', 'nahi', 'nah', 'nope', 'mat', 'mat karo', 'rehne do', 'cancel', 'baad mein', 'abhi nahi', 'not now', 'later'];
        const isPositiveConfirm = POSITIVE_CONFIRMS.some(p => inputLower === p || inputLower === p + ' hai' || inputLower === p + ' ji');
        const isNegativeConfirm = NEGATIVE_CONFIRMS.some(p => inputLower === p);
        const isConfirmation = isPositiveConfirm || isNegativeConfirm;

        // ── Detect service type from last assistant message ──
        const serviceInLastMsg = SERVICE_TYPES.find(s => lastMsg.includes(s.toLowerCase()));
        // Also check for service keywords in Urdu (e.g., "mechanic chahiye?")
        const isServiceQuestion = lastMsg.includes('chahiye') || lastMsg.includes('need') || lastMsg.includes('want') || lastMsg.includes('service') || lastMsg.includes('provider') || lastMsg.includes('dhoond');

        // ── Scan full conversation for active service context ──
        let conversationServiceType = serviceInLastMsg || '';
        if (!conversationServiceType) {
          // Walk backward through history to find the service being discussed
          for (const msg of [...conversationHistory].reverse()) {
            const content = (msg.content || '').toLowerCase();
            const found = SERVICE_TYPES.find(s => content.includes(s.toLowerCase()));
            if (found) { conversationServiceType = found; break; }
            // Also detect Roman Urdu service mentions
            if (content.includes('motor') || content.includes('gaari') || content.includes('car') || content.includes('bike')) { conversationServiceType = 'Mechanic'; break; }
            if (content.includes('ac') && (content.includes('kharab') || content.includes('repair') || content.includes('theek'))) { conversationServiceType = 'AC Technician'; break; }
            if (content.includes('bijli') || content.includes('wire') || content.includes('switch')) { conversationServiceType = 'Electrician'; break; }
            if (content.includes('pani') || content.includes('leak') || content.includes('nalkay') || content.includes('flush')) { conversationServiceType = 'Plumber'; break; }
            if (content.includes('safai') || content.includes('cleaning')) { conversationServiceType = 'Cleaner'; break; }
            if (content.includes('tutor') || content.includes('tuition') || content.includes('teacher') || content.includes('padhai') || content.includes('parhana') || content.includes('parhaana')) { conversationServiceType = 'Tutor'; break; }
            if (content.includes('makeup') || content.includes('facial') || content.includes('mehndi') || content.includes('hair')) { conversationServiceType = 'Beautician'; break; }
            if (content.includes('lakri') || content.includes('furniture') || content.includes('darwaza')) { conversationServiceType = 'Carpenter'; break; }
            if (content.includes('paint') || content.includes('colour') || content.includes('color') || content.includes('wall paint')) { conversationServiceType = 'Painter'; break; }
          }
        }

        // ── Check if last assistant message was asking about subject (tutor flow) ──
        const isSubjectQuestion = lastMsg.includes('subject') || lastMsg.includes('kaunsa') || lastMsg.includes('which') || lastMsg.includes('what subject');
        // Check if last assistant message was asking about sub-services / specific problem
        const isSubServiceQuestion = lastMsg.includes('masla') || lastMsg.includes('problem') || lastMsg.includes('sub-service') || lastMsg.includes('kaunsi service') || lastMsg.includes('kya masla') || lastMsg.includes('kya zaroorat');
        // Check if last assistant message was asking about location
        const isLocationQuestion = lastMsg.includes('area') || lastMsg.includes('location') || lastMsg.includes('kidhar') || lastMsg.includes('kahan') || lastMsg.includes('which area') || lastMsg.includes('kis area');
        // Check if last assistant message was asking about time
        const isTimeQuestion = lastMsg.includes('when') || lastMsg.includes('time') || lastMsg.includes('kab') || lastMsg.includes('waqt');
        // Detect the service context from the previous user message
        const prevUser = lastUser?.content?.toLowerCase() || '';
        const isTutorContext = prevUser.includes('tutor') || prevUser.includes('tuition') || prevUser.includes('teacher') || prevUser.includes('padhai') || lastMsg.includes('tutor') || conversationServiceType === 'Tutor';

        // ── PRIORITY 1: Service confirmation — user says yes/no to "do you need X?" ──
        if (isConfirmation && conversationServiceType && isServiceQuestion) {
          if (isPositiveConfirm) {
            const loc = userContext?.city || '';
            const area = userContext?.area || '';
            userContent = `Yes, search ${conversationServiceType}${loc ? ` in ${area ? area + ', ' : ''}${loc}` : ''}`;
            console.log(`[Agent] Enriched confirmation: ${conversationServiceType}`);
          } else {
            userContent = `No, not ${conversationServiceType}. Show other services.`;
            console.log(`[Agent] Enriched denial: ${conversationServiceType}`);
          }
        }
        // ── PRIORITY 2: Sub-service selection — user clicked a sub-service chip ──
        // When the last assistant message asked "kya masla hai?" and user picks a sub-service,
        // enrich the input so the LLM knows to search with that sub-service filter.
        else if (isSubServiceQuestion && conversationServiceType && !isConfirmation) {
          const loc = userContext?.city || '';
          const area = userContext?.area || '';
          userContent = `I need ${conversationServiceType} for ${rawInput}. Search ${conversationServiceType} providers with sub_service="${rawInput}"${loc ? ` in ${area ? area + ', ' : ''}${loc}` : ''}`;
          console.log(`[Agent] Enriched sub-service selection: "${rawInput}" for ${conversationServiceType}`);
        }
        // ── PRIORITY 3: Subject clarification for tutor flow ──
        else if (isSubjectQuestion && isTutorContext) {
          const loc = userContext?.city || '';
          const area = userContext?.area || '';
          userContent = `Search Tutor for ${rawInput}${loc ? ` in ${area ? area + ', ' : ''}${loc}` : ''}`;
          console.log(`[Agent] Enriched subject: ${rawInput} tutor`);
        }
        // ── PRIORITY 4: Location answer ──
        else if (isLocationQuestion) {
          userContent = conversationServiceType ? `Search ${conversationServiceType} in ${rawInput}` : `My area: ${rawInput}`;
          console.log(`[Agent] Enriched location: ${rawInput}`);
        }
        // ── PRIORITY 5: Time answer ──
        else if (isTimeQuestion) {
          userContent = `I need the service ${rawInput} [This is my answer to your question about timing]`;
        }
        // ── PRIORITY 6: General short answer with service context ──
        else if (isConfirmation && conversationServiceType) {
          // User confirmed something and we have a service context — trigger search
          if (isPositiveConfirm) {
            const loc = userContext?.city || '';
            const area = userContext?.area || '';
            userContent = `Yes, search ${conversationServiceType}${loc ? ` in ${area ? area + ', ' : ''}${loc}` : ''}`;
            console.log(`[Agent] Enriched general confirm: ${conversationServiceType}`);
          } else {
            userContent = `No. Show other services.`;
          }
        }
        // ── PRIORITY 7: Generic short answer ──
        else {
          userContent = `${rawInput} [answer to your last question]`;
        }
      }
    }

    // Add location context hints
    if (userLocation) {
      userContent += ` [User GPS: ${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}]`;
    }
    if (userContext?.city && !userLocation) {
      userContent += ` [User profile location: ${[userContext.area, userContext.city].filter(Boolean).join(', ')}]`;
    }
    messages.push({ role: 'user', content: userContent });

    // Debug: Log final messages array (truncated for readability)
    console.log(`[Agent] Messages array (${messages.length} total):`);
    for (let mi = 0; mi < messages.length; mi++) {
      const m = messages[mi];
      const preview = m.role === 'system' ? '[SYSTEM PROMPT]' : (m.content || '').substring(0, 120);
      console.log(`  [${mi}] role=${m.role} | ${preview}`);
    }

    // 4. LLM Provider Configuration (Gemini Primary → Gemini Secondary → Groq → NVIDIA NIM → deterministic fallback)
    // Primary: Google Gemini via OpenAI-compatible endpoint, others as fallbacks
    const llmProviders: { name: string; url: string; apiKey: string; model: string; extraHeaders?: Record<string, string>; useApiKeyHeader?: boolean }[] = [];

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash-lite';
    if (geminiKey) {
      // Primary Gemini model configuration
      let primaryPrettyName = 'Gemini';
      if (geminiModel.includes('2.5-flash-lite')) {
        primaryPrettyName = 'Gemini 2.5 Flash Lite';
      } else if (geminiModel.includes('2.5-flash')) {
        primaryPrettyName = 'Gemini 2.5 Flash';
      } else if (geminiModel.includes('3.5-flash')) {
        primaryPrettyName = 'Gemini 3.5 Flash';
      } else if (geminiModel.includes('3.1-flash-lite')) {
        primaryPrettyName = 'Gemini 3.1 Flash Lite';
      } else {
        primaryPrettyName = `Gemini (${geminiModel})`;
      }

      llmProviders.push({
        name: primaryPrettyName,
        url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
        apiKey: geminiKey,
        model: geminiModel,
        useApiKeyHeader: false, // Gemini uses standard Bearer token on OpenAI endpoint
      });

      // Secondary Gemini model: Gemini 3.1 Flash Lite (flashlight)
      // If the primary model is already set to Gemini 3.1 Flash Lite, fall back to 2.5-flash-lite as secondary.
      const secondaryModel = geminiModel === 'gemini-3.1-flash-lite' ? 'gemini-2.5-flash-lite' : 'gemini-3.1-flash-lite';
      const secondaryPrettyName = secondaryModel === 'gemini-3.1-flash-lite' ? 'Gemini 3.1 Flash Lite (flashlight)' : 'Gemini 2.5 Flash Lite';

      llmProviders.push({
        name: secondaryPrettyName,
        url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
        apiKey: geminiKey,
        model: secondaryModel,
        useApiKeyHeader: false, // Gemini uses standard Bearer token on OpenAI endpoint
      });

      // Add working Gemini 2.5 Flash Lite as a tertiary fallback if it is not already the primary or secondary
      if (geminiModel !== 'gemini-2.5-flash-lite' && secondaryModel !== 'gemini-2.5-flash-lite') {
        llmProviders.push({
          name: 'Gemini 2.5 Flash Lite',
          url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
          apiKey: geminiKey,
          model: 'gemini-2.5-flash-lite',
          useApiKeyHeader: false,
        });
      }
    }

    // Fallback 1: Groq
    const groqKey = Deno.env.get('GROQ_API_KEY');
    const groqModel = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile';
    if (groqKey) {
      llmProviders.push({
        name: 'Groq',
        url: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: groqKey,
        model: groqModel,
      });
    }

    // Fallback 2: NVIDIA NIM (OpenAI-compatible API)
    const nvidiaKey = Deno.env.get('NVIDIA_NIM_API_KEY');
    const nvidiaBase = Deno.env.get('NVIDIA_NIM_BASE_URL') || 'https://integrate.api.nvidia.com/v1';
    const nvidiaModel = Deno.env.get('NVIDIA_NIM_MODEL') || 'meta/llama-3.1-70b-instruct';
    if (nvidiaKey) {
      llmProviders.push({
        name: 'NVIDIA NIM',
        url: `${nvidiaBase.replace(/\/+$/, '')}/chat/completions`,
        apiKey: nvidiaKey,
        model: nvidiaModel,
      });
    }

    if (llmProviders.length === 0) {
      // No LLM keys at all — deterministic fallback
      return jsonResponse({
        status: 'conversation',
        message: 'Assalam-u-Alaikum! Main Ustad G hoon. Abhi mera AI system start ho raha hai — thori der mein try karein. 🙏',
        suggestedActions: ['Try again'],
        total_duration_ms: Date.now() - startTime,
      });
    }

    // 5. Try each LLM provider in order (Gemini → Groq → NVIDIA NIM)
    console.log(`[Agent] LLM providers configured: ${llmProviders.map(p => `${p.name} (${p.model})`).join(' → ')} | useApiKeyHeader: ${llmProviders.map(p => !!p.useApiKeyHeader).join(', ')}`);
    const MAX_ITERATIONS = 5; // Allow multi-step tool calls: intent→tool→result→tool2→final
    const PER_CALL_TIMEOUT_MS = 10_000; // 10s per LLM call — if exceeded, try next provider
    let finalResponse: Record<string, unknown> | null = null;
    let usedProvider = '';
    let capturedProviders: Record<string, unknown>[] | null = null; // Capture search_providers results for structured UI
    let capturedBookings: Record<string, unknown>[] | null = null; // Capture get_user_bookings results for booking cards
    let capturedCancelledBooking: Record<string, unknown> | null = null; // Capture cancel_booking result
    let capturedSubServices: { service_type: string; sub_services: { name: string; description: string; avg_price: number }[] } | null = null; // Capture get_provider_services results

    for (const provider of llmProviders) {
      // Reset messages for each provider attempt (keep system + history + user message)
      const providerMessages = [...messages];
      let iteration = 0;
      let providerFailed = false;
      usedProvider = provider.name;

      console.log(`[Agent] ━━━ Trying LLM provider: ${provider.name} (${provider.model}) | auth: ${provider.useApiKeyHeader ? 'x-goog-api-key' : 'Bearer'} ━━━`);

      while (iteration < MAX_ITERATIONS) {
        iteration++;
        const t = Date.now();

        let llmRes: Response;
        try {
          // Timeout: abort if LLM call takes too long
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), PER_CALL_TIMEOUT_MS);

          llmRes = await fetch(provider.url, {
            method: 'POST',
            headers: {
              ...(provider.useApiKeyHeader
                ? { 'x-goog-api-key': provider.apiKey }
                : { 'Authorization': `Bearer ${provider.apiKey}` }),
              'Content-Type': 'application/json',
              ...(provider.extraHeaders || {}),
            },
            body: JSON.stringify({
              model: provider.model,
              messages: providerMessages,
              tools: TOOL_DEFINITIONS,
              tool_choice: 'auto',
              temperature: 0.6,
              max_tokens: 700, // Enough for multi-turn conversation JSON responses
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
        } catch (fetchErr) {
          const errMsg = (fetchErr as Error).message || 'Unknown error';
          const isTimeout = errMsg.includes('abort') || (fetchErr as Error).name === 'AbortError';
          console.error(`[Agent] ${provider.name} ${isTimeout ? 'TIMEOUT' : 'fetch error'}:`, errMsg);
          traces.push({
            node: 'agentNode', step: iteration, action: `${provider.name} API call`,
            input: rawInput.substring(0, 100),
            output: isTimeout ? `Timeout after ${PER_CALL_TIMEOUT_MS}ms` : `Fetch error: ${errMsg}`,
            reason: isTimeout ? `${provider.name} took too long (>${PER_CALL_TIMEOUT_MS}ms)` : `${provider.name} network/fetch error`,
            status: 'failure',
            duration_ms: Date.now() - t,
          });
          providerFailed = true;
          break;
        }

        console.log(`[Agent] ${provider.name} HTTP status: ${llmRes.status}`);

        if (!llmRes.ok) {
          const errText = await llmRes.text();
          console.error(`[Agent] ❌ ${provider.name} FAILED (HTTP ${llmRes.status}):\n${errText.substring(0, 1000)}`);
          traces.push({
            node: 'agentNode', step: iteration, action: `${provider.name} API call`,
            input: rawInput.substring(0, 100), output: `Error ${llmRes.status}: ${errText.substring(0, 500)}`,
            reason: `${provider.name} returned HTTP ${llmRes.status}`, status: 'failure',
            duration_ms: Date.now() - t,
          });
          providerFailed = true;
          break;
        }

        const llmData = await llmRes.json();
        
        // Add a temporary debug trace to inspect the raw Gemini exchange
        traces.push({
          node: 'agentNodeDebug',
          step: iteration,
          action: `Gemini Exchange Debug`,
          input: JSON.stringify(providerMessages),
          output: JSON.stringify(llmData),
          reason: `Inspect raw messages and Gemini response in Edge Function`,
          status: 'success',
          duration_ms: Date.now() - t,
        });

        const choice = llmData.choices?.[0];
        const assistantMessage = choice?.message;
        const finishReason = choice?.finish_reason || 'unknown';
        const usageInfo = llmData.usage ? `tokens: ${llmData.usage.prompt_tokens || '?'}→${llmData.usage.completion_tokens || '?'}` : 'no usage data';

        console.log(`[Agent] ${provider.name} iter=${iteration} | finish=${finishReason} | ${usageInfo} | tool_calls=${assistantMessage?.tool_calls?.length || 0} | content_len=${(assistantMessage?.content || '').length}`);

        if (!assistantMessage) {
          console.error(`[Agent] ❌ No message in ${provider.name} response. Raw: ${JSON.stringify(llmData).substring(0, 500)}`);
          providerFailed = true;
          break;
        }

        // Check for empty response (glitch in some model endpoints where they return empty completion)
        const assistantContent = assistantMessage.content || '';
        const toolCalls = assistantMessage.tool_calls || [];
        const hasText = assistantContent.trim().length > 0;
        const hasTools = toolCalls.length > 0;

        // Gemma/text-based function call detection
        const emptyFnCallMatch = assistantContent.match(/<function=(\w+)>([\s\S]*?)<\/function>/);
        const hasTextTools = !!emptyFnCallMatch;

        if (!hasText && !hasTools && !hasTextTools) {
          console.error(`[Agent] ❌ Empty assistant response from ${provider.name} (no text and no tools). Treating as provider failure.`);
          providerFailed = true;
          break;
        }

        // Check if LLM wants to call tools
        if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
          // Add assistant message with tool calls to history
          providerMessages.push(assistantMessage);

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

            console.log(`[Agent] Tool call (${provider.name}): ${toolName}(${JSON.stringify(toolArgs).substring(0, 200)})`);

            const toolResult = await executeTool(toolName, toolArgs, user.id);

            // Capture search_providers results for structured provider cards
            if (toolName === 'search_providers' && (toolResult as Record<string, unknown>).success) {
              capturedProviders = (toolResult as Record<string, unknown>).providers as Record<string, unknown>[];
              console.log(`[Agent] Captured ${capturedProviders.length} providers for structured UI`);
            }

            // Capture get_provider_services results for sub-service chips
            if (toolName === 'get_provider_services' && (toolResult as Record<string, unknown>).success) {
              const tr = toolResult as Record<string, unknown>;
              capturedSubServices = {
                service_type: tr.service_type as string,
                sub_services: (tr.sub_services as { name: string; description: string; avg_price: number }[]) || [],
              };
              console.log(`[Agent] Captured ${capturedSubServices.sub_services.length} sub-services for ${capturedSubServices.service_type}`);
            }

            // Capture get_user_bookings results for booking cards
            if (toolName === 'get_user_bookings' && (toolResult as Record<string, unknown>).success) {
              capturedBookings = (toolResult as Record<string, unknown>).bookings as Record<string, unknown>[];
              console.log(`[Agent] Captured ${capturedBookings?.length || 0} bookings for UI`);
            }

            // Capture cancel_booking result
            if (toolName === 'cancel_booking' && (toolResult as Record<string, unknown>).success) {
              capturedCancelledBooking = (toolResult as Record<string, unknown>).cancelledBooking as Record<string, unknown>;
              console.log(`[Agent] Captured cancelled booking: ${capturedCancelledBooking?.booking_code}`);
            }

            traces.push({
              node: `tool_${toolName}`, step: iteration,
              action: `Tool: ${toolName}`,
              input: JSON.stringify(toolArgs).substring(0, 200),
              output: JSON.stringify(toolResult).substring(0, 300),
              reason: `${provider.name} LLM decided to call ${toolName}`,
              status: (toolResult as Record<string, unknown>).success ? 'success' : 'failure',
              duration_ms: Date.now() - t,
            });

            // Add tool result to messages — ALWAYS send only summary to LLM, never raw data
            // Full data is captured separately and sent to mobile app for rich UI rendering
            let toolContent: string;
            const tr = toolResult as Record<string, unknown>;
            
            if (toolName === 'search_providers') {
              toolContent = JSON.stringify({ success: tr.success, summary: tr.search_summary, total: tr.total });
            } else if (toolName === 'get_user_bookings') {
              toolContent = JSON.stringify({ success: tr.success, summary: tr.summary, total: (tr.bookings as unknown[])?.length || 0 });
            } else if (toolName === 'check_availability') {
              toolContent = JSON.stringify({ success: tr.success, summary: tr.summary });
            } else if (toolName === 'create_booking') {
              const bk = tr.booking as Record<string, unknown> | undefined;
              toolContent = JSON.stringify({
                success: tr.success,
                summary: bk ? `Booking confirmed: ${bk.booking_code} with ${bk.provider_name} on ${bk.date} at ${bk.time}` : (tr.error || 'Booking failed'),
              });
            } else if (toolName === 'cancel_booking') {
              const cb = tr.cancelledBooking as Record<string, unknown> | undefined;
              toolContent = JSON.stringify({
                success: tr.success,
                summary: cb ? `Booking ${cb.booking_code} cancelled successfully (${cb.service_category} — ${cb.provider_name})` : (tr.error || 'Cancellation failed'),
              });
            } else if (toolName === 'get_provider_services') {
              // Send sub-service names to LLM so it can include them in suggestedActions
              const subSvcs = (tr.sub_services as { name: string }[]) || [];
              toolContent = JSON.stringify({
                success: tr.success,
                service_type: tr.service_type,
                sub_services: subSvcs.map(s => s.name),
                total: tr.total,
              });
            } else if (toolName === 'geocode_location') {
              toolContent = JSON.stringify({ success: tr.success, summary: `Resolved to ${tr.formatted_address || 'unknown location'}` });
            } else {
              // Unknown tool — send minimal info
              toolContent = JSON.stringify({ success: tr.success, error: tr.error || null });
            }
            providerMessages.push({
              role: 'tool',
              content: toolContent,
              tool_call_id: toolCall.id,
              name: toolName,
            });
          }

          // Continue loop — LLM will process tool results and decide next step
          continue;
        }

        // ── Gemma/text-based function call detection ──
        // Some models (e.g. Gemma 4) output function calls as text:
        //   <function=search_providers>{"service_type": "AC Technician", ...}</function>
        // Detect and execute these, then feed result back to the LLM.
        const content = assistantMessage.content || '';
        const fnCallMatch = content.match(/<function=(\w+)>([\s\S]*?)<\/function>/);
        if (fnCallMatch && iteration < MAX_ITERATIONS) {
          const toolName = fnCallMatch[1];
          let toolArgs: Record<string, unknown> = {};
          try {
            toolArgs = JSON.parse(fnCallMatch[2].trim());
          } catch {
            toolArgs = {};
          }

          // Add user location to search if available
          if (toolName === 'search_providers' && userLocation) {
            toolArgs.user_lat = userLocation.lat;
            toolArgs.user_lng = userLocation.lng;
          }

          console.log(`[Agent] Text-based tool call (${provider.name}): ${toolName}(${JSON.stringify(toolArgs).substring(0, 200)})`);

          const toolResult = await executeTool(toolName, toolArgs, user.id);

          traces.push({
            node: `tool_${toolName}`, step: iteration,
            action: `Tool: ${toolName}`,
            input: JSON.stringify(toolArgs).substring(0, 200),
            output: JSON.stringify(toolResult).substring(0, 300),
            reason: `${provider.name} text-based function call for ${toolName}`,
            status: (toolResult as Record<string, unknown>).success ? 'success' : 'failure',
            duration_ms: Date.now() - t,
          });

          // Strip the function call from the message and add tool result as context
          const cleanedMsg = content.replace(/<function=\w+>[\s\S]*?<\/function>/g, '').trim();
          providerMessages.push({ role: 'assistant', content: cleanedMsg || `I will handle that for you.` });

          // Capture results for mobile app (same as native tool-calling path)
          if (toolName === 'search_providers' && (toolResult as Record<string, unknown>).success) {
            capturedProviders = (toolResult as Record<string, unknown>).providers as Record<string, unknown>[];
          }
          if (toolName === 'get_provider_services' && (toolResult as Record<string, unknown>).success) {
            const trCapture = toolResult as Record<string, unknown>;
            capturedSubServices = {
              service_type: trCapture.service_type as string,
              sub_services: (trCapture.sub_services as { name: string; description: string; avg_price: number }[]) || [],
            };
            console.log(`[Agent] (text-path) Captured ${capturedSubServices.sub_services.length} sub-services for ${capturedSubServices.service_type}`);
          }
          if (toolName === 'get_user_bookings' && (toolResult as Record<string, unknown>).success) {
            capturedBookings = (toolResult as Record<string, unknown>).bookings as Record<string, unknown>[];
          }
          if (toolName === 'cancel_booking' && (toolResult as Record<string, unknown>).success) {
            capturedCancelledBooking = (toolResult as Record<string, unknown>).cancelledBooking as Record<string, unknown>;
          }

          // Send only summary to LLM — never raw data
          const tr = toolResult as Record<string, unknown>;
          let textToolSummary: string;
          if (toolName === 'search_providers') {
            textToolSummary = (tr.search_summary as string) || `Found ${tr.total} providers`;
          } else if (toolName === 'get_user_bookings') {
            textToolSummary = (tr.summary as string) || `Found ${(tr.bookings as unknown[])?.length || 0} bookings`;
          } else if (toolName === 'create_booking') {
            const bk = tr.booking as Record<string, unknown> | undefined;
            textToolSummary = bk ? `Booking confirmed: ${bk.booking_code}` : (tr.error as string || 'Booking failed');
          } else if (toolName === 'cancel_booking') {
            const cb = tr.cancelledBooking as Record<string, unknown> | undefined;
            textToolSummary = cb ? `Booking ${cb.booking_code} cancelled` : (tr.error as string || 'Cancellation failed');
          } else {
            textToolSummary = (tr.summary as string) || JSON.stringify(tr).substring(0, 200);
          }
          providerMessages.push({
            role: 'user',
            content: `[Tool Result]: ${textToolSummary}\n\nRespond to the user with a short, friendly message based on the above result. The app will render rich UI cards automatically — do NOT list details in your message text.`,
          });

          // Continue loop — LLM will process tool results
          continue;
        }

        // No tool calls — LLM is done, parse final response
        console.log(`[Agent] ✅ ${provider.name} (${provider.model}) FINAL response after ${iteration} iteration(s): "${content.substring(0, 200)}"`);
        traces.push({
          node: 'agentResponse', step: iteration, action: `${provider.name} final response`,
          input: rawInput.substring(0, 100),
          output: content.substring(0, 300),
          reason: `${provider.name} (${provider.model}) composed response after ${iteration} iteration(s)`,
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

        // ── AGENTIC FLOW: Show providers one-by-one, cycling on "aur options" ──
        // The AI picks the BEST provider and shows a booking confirmation card.
        // If user asks for more options, we skip previously shown providers.
        if (capturedProviders && capturedProviders.length > 0) {
          // Detect how many providers were already shown in conversation history
          // by counting bookingConfirm-like assistant messages that mention provider names
          const shownProviderNames = new Set<string>();
          for (const hist of conversationHistory) {
            if (hist.role === 'assistant' && hist.content) {
              // Extract provider names from previous booking confirm messages
              for (const p of capturedProviders) {
                const pName = (p as Record<string, unknown>).business_name as string;
                if (pName && hist.content.includes(pName)) {
                  shownProviderNames.add(pName);
                }
              }
            }
          }

          // Detect if user is asking for alternatives
          const lowerInput = rawInput.toLowerCase();
          const isAskingMore = /aur|other|next|dusra|dosra|teesra|different|option|alternative|another/.test(lowerInput);

          // Pick the first provider NOT already shown (if asking for more)
          let selectedIdx = 0;
          if (isAskingMore && shownProviderNames.size > 0) {
            for (let i = 0; i < capturedProviders.length; i++) {
              const pName = (capturedProviders[i] as Record<string, unknown>).business_name as string;
              if (!shownProviderNames.has(pName)) {
                selectedIdx = i;
                break;
              }
              // If all have been shown, wrap back to 0
              if (i === capturedProviders.length - 1) {
                selectedIdx = -1; // No more new options
              }
            }
          }

          // All providers already shown
          if (selectedIdx === -1) {
            finalResponse = {
              message: `Ye sab available providers hain is area mein 👆 Kya aap in mein se kisi ko book karna chahte hain?`,
              suggestedActions: capturedProviders.slice(0, 3).map((p) =>
                `${(p as Record<string, unknown>).business_name} ko book karo`
              ),
            };
            console.log(`[Agent] All ${capturedProviders.length} providers already shown — listing all`);
          } else {
            const top = capturedProviders[selectedIdx] as Record<string, unknown>;
            const slots = (top.available_slots as Record<string, unknown>[]) || [];
            const nextSlot = slots[0] as Record<string, unknown> | undefined;

            // Build the service type from context
            const serviceType = (top as any).service_categories?.name ||
              ((finalResponse as Record<string, unknown>).message as string || '').match(/AC Technician|Electrician|Plumber|Tutor|Beautician|Cleaner|Carpenter|Mechanic|Painter/i)?.[0] ||
              'Service';

            // Format the next available time
            let timeStr = 'Next available slot';
            if (nextSlot) {
              const slotDate = nextSlot.slot_date as string;
              const startTime = nextSlot.start_time as string;
              const endTime = nextSlot.end_time as string;
              const dateObj = new Date(slotDate + 'T00:00:00');
              const today = new Date();
              const tomorrow = new Date(today);
              tomorrow.setDate(tomorrow.getDate() + 1);
              const dayLabel = dateObj.toDateString() === today.toDateString() ? 'Aaj' :
                               dateObj.toDateString() === tomorrow.toDateString() ? 'Kal' :
                               dateObj.toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'short' });
              const fmtTime = (t: string) => {
                const [h, m] = t.split(':').map(Number);
                const ampm = h >= 12 ? 'PM' : 'AM';
                return `${h > 12 ? h - 12 : h || 12}:${String(m).padStart(2, '0')} ${ampm}`;
              };
              timeStr = `${dayLabel}, ${fmtTime(startTime)} - ${fmtTime(endTime)}`;
            }

            const locationStr = [top.area, top.city].filter(Boolean).join(', ');
            const remaining = capturedProviders.length - selectedIdx - 1;

            // Build conversational message — keep it SHORT, cards handle the details
            let msgText: string;
            if (isAskingMore && selectedIdx > 0) {
              msgText = `Ye aik aur option hai aapke liye 👇${remaining > 0 ? ` (${remaining} aur bhi available hain)` : ''}`;
            } else {
              msgText = `Maine aapke liye best ${serviceType} dhoond liya hai! ⭐${remaining > 0 ? ` (${remaining} aur bhi available hain)` : ''}`;
            }

            // Build suggested actions
            const suggestedActions = ['Haan confirm karo'];
            if (remaining > 0) {
              suggestedActions.push('Aur options dikhao');
            }
            suggestedActions.push('Cancel');

            finalResponse = {
              status: 'booking_confirm',
              message: msgText,
              bookingConfirm: {
                providerName: top.business_name as string,
                providerId: top.id as string,
                serviceType,
                location: locationStr,
                time: timeStr,
                slotId: nextSlot?.id as string || '',
                rating: Number(top.rating),
                distance: top.distance_text as string || `${Number(top.distance_km).toFixed(1)} km`,
                priceMin: Number(top.price_min) || 0,
                priceMax: Number(top.price_max) || 0,
                verified: Boolean(top.verified),
                trustScore: Number(top.trust_score),
                completedJobs: Number(top.completed_jobs),
              },
              suggestedActions,
            };
            console.log(`[Agent] Agentic flow: selected #${selectedIdx + 1} "${top.business_name}" (${top.rating}★, ${top.distance_text})${isAskingMore ? ' [user asked for more]' : ''}`);
          }
        }

        // ── AGENTIC FLOW: Force-inject sub-services into suggestedActions ──
        // When LLM called get_provider_services but forgot to include sub-service names
        // in its response, inject them server-side to guarantee they appear as chips.
        if (capturedSubServices && capturedSubServices.sub_services.length > 0 && !capturedProviders) {
          const subNames = capturedSubServices.sub_services.map(s => s.name);
          const currentActions = (finalResponse as Record<string, unknown>).suggestedActions as string[] || [];
          const hasSubServices = subNames.some(n => currentActions.includes(n));
          if (!hasSubServices) {
            (finalResponse as Record<string, unknown>).suggestedActions = subNames;
            console.log(`[Agent] Injected ${subNames.length} sub-service names into suggestedActions: ${subNames.join(', ')}`);
          }
        }

        break;
      }

      // If this provider succeeded, stop trying others
      if (finalResponse) {
        console.log(`[Agent] Success with ${provider.name}`);
        break;
      }

      // If provider failed, log and try next one
      if (providerFailed) {
        console.warn(`[Agent] ${provider.name} failed, trying next provider...`);
        continue;
      }
    }

    // 6. Build response for mobile app
    if (!finalResponse) {
      // Collect error details from traces for debugging
      const errorTraces = traces.filter(t => t.status === 'failure');
      const errorSummary = errorTraces.map(t => `${t.action}: ${(t.output as string || '').substring(0, 150)}`).join(' | ');
      console.error(`[Agent] ALL providers failed. Errors: ${errorSummary}`);

      // Context-aware fallback: if we captured data, show a relevant message instead of generic error
      if (capturedBookings && capturedBookings.length > 0) {
        finalResponse = {
          message: `Ye hain aapki bookings 👇`,
          suggestedActions: ['Naya service dhundo', 'Cancel booking'],
        };
      } else if (capturedCancelledBooking) {
        finalResponse = {
          message: `Booking cancel ho gayi hai ✅`,
          suggestedActions: ['Naya service dhundo'],
        };
      } else {
        // ── Conversational fallback via chat.ts (Bug #7 fix) ──
        // Instead of showing a cold generic error, try to give a warm
        // Ustad G personality response for conversational messages.
        console.log(`[Agent] Attempting conversational fallback for: "${rawInput}"`);
        try {
          const chatHistory = conversationHistory.slice(-6).map(m => ({
            role: m.role as 'user' | 'assistant',
            content: m.content || '',
          }));
          const chatResponse = await generateChatResponse(rawInput, chatHistory);
          finalResponse = {
            message: chatResponse.message,
            suggestedActions: chatResponse.suggestedActions || ['AC Technician', 'Electrician', 'Plumber', 'Tutor', 'Beautician', 'Cleaner', 'Carpenter', 'Mechanic', 'Painter'],
          };
          console.log(`[Agent] Conversational fallback succeeded: "${chatResponse.message.substring(0, 80)}"`);
        } catch (chatErr) {
          console.error(`[Agent] Conversational fallback also failed:`, (chatErr as Error).message);
          finalResponse = {
            message: `Maaf kijiye, abhi service temporarily unavailable hai 😔 Thori der baad dobara try karein.`,
            suggestedActions: ['Dobara try karein'],
          };
        }
      }
    }

    // ── Safety net: ensure greetings always have all 9 categories ──
    const ALL_CATEGORIES = ['AC Technician', 'Electrician', 'Plumber', 'Tutor', 'Beautician', 'Cleaner', 'Carpenter', 'Mechanic', 'Painter'];
    const actions = (finalResponse as Record<string, unknown>).suggestedActions as string[] | undefined;
    const msgText = ((finalResponse as Record<string, unknown>).message as string || '').toLowerCase();
    const isGreetingResponse = msgText.includes('kya service') || msgText.includes('what service') || msgText.includes('what can i help') || msgText.includes('kya madad') || msgText.includes('service chahiye') || msgText.includes('batayein') || msgText.includes('service booking');
    // If response looks like a greeting/intro but has fewer than 5 suggested actions, inject all categories
    if (isGreetingResponse && (!actions || actions.length < 5)) {
      (finalResponse as Record<string, unknown>).suggestedActions = ALL_CATEGORIES;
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
      userBookings: capturedBookings || null,
      cancelledBooking: capturedCancelledBooking || null,
      suggestedActions: (finalResponse as Record<string, unknown>).suggestedActions || [],
      agentSteps: (finalResponse as Record<string, unknown>).agentSteps || traces.map(t => ({
        title: t.action as string,
        status: t.status as string,
      })),
      total_duration_ms: Date.now() - startTime,
      usedProvider, // Which LLM model served this response
      traces,
      debugInfo: {
        usedProvider,
        total_duration_ms: Date.now() - startTime,
        attempts: traces.filter(t => t.action && typeof t.action === 'string' && t.action.includes('API call')).map(t => ({
          provider: (t.action as string).replace(' API call', ''),
          status: t.status,
          duration_ms: t.duration_ms,
          error: t.status === 'failure' ? t.output : undefined,
        })),
      },
    };

    console.log(`[Agent] ━━━ DONE ━━━ Provider: ${usedProvider} | Duration: ${Date.now() - startTime}ms | Message: "${((finalResponse as Record<string, unknown>).message as string || '').substring(0, 100)}"`);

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

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function detectFastServiceIntent(rawInput: string): {
  serviceType: string;
  subService?: string;
  area?: string;
  city?: string;
} | null {
  const lower = rawInput.toLowerCase();
  const serviceType =
    /\b(ac|air conditioner|cooling|thandi|cool)\b/.test(lower) ? 'AC Technician' :
    /\b(bijli|electrician|switch|wire|ups|light)\b/.test(lower) ? 'Electrician' :
    /\b(plumber|pani|pipe|leak|tap|nalka|nalkay)\b/.test(lower) ? 'Plumber' :
    /\b(cleaner|safai|cleaning)\b/.test(lower) ? 'Cleaner' :
    /\b(mechanic|gaari|car|bike|motor)\b/.test(lower) ? 'Mechanic' :
    /\b(carpenter|furniture|lakri|darwaza|mistri)\b/.test(lower) ? 'Carpenter' :
    /\b(tutor|teacher|tuition|padhai|math|english)\b/.test(lower) ? 'Tutor' :
    /\b(beautician|makeup|facial|mehndi|parlour)\b/.test(lower) ? 'Beautician' :
    /\b(painter|paint|rang|colour|color)\b/.test(lower) ? 'Painter' :
    null;

  if (!serviceType) return null;

  const hasProblemSignal = /\b(nahi|nhi|not|kharab|repair|masla|issue|problem|toot|band|leak|tapak|cooling|thandi|gas|fix)\b/.test(lower);
  const asksOnlyCategory = /\b(chahiye|need|required)\b/.test(lower) && !hasProblemSignal;
  if (asksOnlyCategory) return null;

  const area = detectArea(rawInput);
  const city = detectCity(rawInput);

  return {
    serviceType,
    subService: detectSubService(serviceType, lower),
    area,
    city,
  };
}

function detectSubService(serviceType: string, lower: string): string | undefined {
  if (serviceType === 'AC Technician') {
    if (/gas/.test(lower)) return 'AC Gas Refill';
    if (/install|lagani|lagwana/.test(lower)) return 'AC Installation';
    if (/safai|clean/.test(lower)) return 'AC Deep Cleaning';
    return 'AC Repair';
  }
  if (serviceType === 'Electrician') {
    if (/switch|board/.test(lower)) return 'Switchboard Installation';
    if (/wire|short/.test(lower)) return 'Wiring & Rewiring';
    if (/fan|pankha/.test(lower)) return 'Fan Installation';
    return 'Electrical Repair';
  }
  if (serviceType === 'Plumber') {
    if (/pipe|leak|tapak/.test(lower)) return 'Pipe Repair';
    if (/tap|nalka|nalkay/.test(lower)) return 'Tap Installation';
    if (/drain|naali/.test(lower)) return 'Drain Cleaning';
    return 'Pipe Repair';
  }
  return undefined;
}

function detectServiceFromHistory(
  conversationHistory: { role: string; content: string }[],
): string | null {
  const joined = conversationHistory.map((m) => m.content || '').join(' ').toLowerCase();
  return /ac technician|ac|cooling/.test(joined) ? 'AC Technician' :
    /electrician|bijli|switch|wire/.test(joined) ? 'Electrician' :
    /plumber|pani|pipe|leak/.test(joined) ? 'Plumber' :
    /cleaner|safai/.test(joined) ? 'Cleaner' :
    /mechanic|gaari|car|bike/.test(joined) ? 'Mechanic' :
    /carpenter|furniture|lakri/.test(joined) ? 'Carpenter' :
    /tutor|teacher|tuition/.test(joined) ? 'Tutor' :
    /beautician|makeup|facial/.test(joined) ? 'Beautician' :
    /painter|paint/.test(joined) ? 'Painter' :
    null;
}

function detectArea(rawInput: string): string | undefined {
  const areas = [
    // Islamabad Sectors
    'G-13', 'G-11', 'G-10', 'G-9', 'G-8', 'G-7', 'G-6', 'G-5',
    'F-17', 'F-15', 'F-11', 'F-10', 'F-8', 'F-7', 'F-6', 'F-5',
    'I-14', 'I-10', 'I-9', 'I-8', 'I-16',
    'E-11', 'E-7', 'D-12', 'H-13',
    'Blue Area',
    // Rawalpindi areas
    'Satellite Town', 'Saddar', 'Chaklala', 'Westridge', 'Shamsabad',
    'Adiala Road', 'Rawat', 'Taxila', 'Wah Cantt',
    // Lahore areas
    'Gulberg', 'Johar Town', 'DHA Phase 5', 'DHA Phase 6', 'DHA Phase 7',
    'DHA Phase 8', 'DHA', 'Model Town', 'Faisal Town',
    'Samanabad', 'Iqbal Town', 'Garhi Shahu', 'Wapda Town', 'Valencia',
    'Cavalry Ground', 'Cantt', 'Bahria Town', 'Shadman',
    'Garden Town', 'Township', 'Allama Iqbal Town', 'Lahore Cantt',
    // Karachi areas
    'Clifton', 'Defence', 'Gulshan-e-Iqbal', 'Gulistan-e-Johar',
    'North Nazimabad', 'Nazimabad', 'PECHS', 'Korangi', 'Malir',
    'Saddar Karachi', 'Tariq Road', 'Bahadurabad',
    // Other major city areas
    'Peoples Colony', 'Ghulam Muhammad Abad', 'Jinnah Colony',
    'Civil Lines', 'Madina Town', 'Susan Road',
    // Generic fallbacks
    'Bahria Town', 'Defence', 'Askari',
  ];
  const upper = rawInput.toUpperCase();
  // Also match Islamabad sector patterns like "G13", "F-10", "I-8" etc.
  const sectorMatch = rawInput.match(/\b([A-Za-z])-?(\d{1,2})\b/);
  if (sectorMatch) {
    const sector = `${sectorMatch[1].toUpperCase()}-${sectorMatch[2]}`;
    if (['G', 'F', 'I', 'E', 'D', 'H'].includes(sectorMatch[1].toUpperCase())) {
      return sector;
    }
  }
  return areas.find((area) => upper.includes(area.toUpperCase()));
}

function detectCity(rawInput: string): string | undefined {
  const lower = rawInput.toLowerCase();
  const cityMap: [RegExp, string][] = [
    [/\bislamabad\b/, 'Islamabad'],
    [/\brawalpindi\b|\bpindi\b/, 'Rawalpindi'],
    [/\blahore\b/, 'Lahore'],
    [/\bkarachi\b/, 'Karachi'],
    [/\bfaisalabad\b/, 'Faisalabad'],
    [/\bmultan\b/, 'Multan'],
    [/\bpeshawar\b/, 'Peshawar'],
    [/\bquetta\b/, 'Quetta'],
    [/\bsialkot\b/, 'Sialkot'],
    [/\bgujranwala\b/, 'Gujranwala'],
    [/\bsargodha\b/, 'Sargodha'],
    [/\bbahawalpur\b/, 'Bahawalpur'],
    [/\bhyderabad\b/, 'Hyderabad'],
    [/\babbottabad\b/, 'Abbottabad'],
    [/\bmardan\b/, 'Mardan'],
    [/\bsahiwal\b/, 'Sahiwal'],
    [/\bjhelum\b/, 'Jhelum'],
    [/\bmirpur\b/, 'Mirpur'],
    [/\bmuzaffarabad\b/, 'Muzaffarabad'],
    [/\bwah\b/, 'Wah Cantt'],
  ];
  for (const [regex, city] of cityMap) {
    if (regex.test(lower)) return city;
  }
  return undefined;
}

function pickProviderIndex(
  providers: Record<string, unknown>[],
  conversationHistory: { role: string; content: string }[],
): number {
  const shownNames = new Set<string>();
  for (const msg of conversationHistory) {
    const content = msg.content || '';
    for (const provider of providers) {
      const name = provider.business_name as string;
      if (name && content.includes(name)) shownNames.add(name);
    }
  }
  const nextIdx = providers.findIndex((provider) => !shownNames.has(provider.business_name as string));
  return nextIdx >= 0 ? nextIdx : 0;
}

function buildBookingConfirmResponse(params: {
  sessionId: string;
  provider: Record<string, unknown>;
  serviceType: string;
  remaining: number;
  message: string;
  traces: Record<string, unknown>[];
  startedAt: number;
}) {
  const slots = (params.provider.available_slots as Record<string, unknown>[]) || [];
  const nextSlot = slots[0];
  const location = [params.provider.area, params.provider.city].filter(Boolean).join(', ');
  return {
    status: 'booking_confirm',
    sessionId: params.sessionId,
    message: params.message,
    bookingConfirm: {
      providerName: params.provider.business_name as string,
      providerId: params.provider.id as string,
      serviceType: params.serviceType,
      location,
      time: 'Next available slot',
      slotId: nextSlot?.id as string || '',
      rating: Number(params.provider.rating),
      distance: params.provider.distance_text as string || `${Number(params.provider.distance_km || 0).toFixed(1)} km`,
      priceMin: Number(params.provider.price_min) || 0,
      priceMax: Number(params.provider.price_max) || 0,
      verified: Boolean(params.provider.verified),
      trustScore: Number(params.provider.trust_score),
      completedJobs: Number(params.provider.completed_jobs),
    },
    suggestedActions: params.remaining > 0
      ? ['Aur options dikhao', 'Cancel', 'Confirm Booking']
      : ['Cancel', 'Confirm Booking'],
    agentSteps: [
      { title: 'Intent Parsed', status: 'completed' },
      { title: 'Location Resolved', status: 'completed' },
      { title: 'Providers Found', status: 'completed' },
      { title: 'Ranked Options', status: 'completed' },
    ],
    traces: params.traces,
    total_duration_ms: Date.now() - params.startedAt,
  };
}
