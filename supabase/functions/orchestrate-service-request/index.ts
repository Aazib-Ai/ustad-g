/**
 * orchestrate-service-request/index.ts
 *
 * Main Edge Function — intelligent AI chat + full agentic workflow.
 * POST /orchestrate-service-request
 * Body: { rawInput: string, sessionId?: string, location?: { lat, lng }, conversationHistory?: Array }
 *
 * Routes:
 *   - General conversation → Groq LLM conversational response
 *   - Service request → Intent → Clarification? → Geocode → Providers → Distance → Rank → Response
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';
import { parseIntent } from '../_shared/intent.ts';
import { generateChatResponse, isConversationalMessage } from '../_shared/chat.ts';
import { geocode, calculateDistances } from '../_shared/geocode.ts';
import { rankProviders } from '../_shared/ranking.ts';
import type { ChatMessage } from '../_shared/chat.ts';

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
    const rawInput = (body.rawInput || '').trim();
    if (!rawInput || rawInput.length > 500) {
      return errorResponse('Input required (max 500 chars)', 400, 'INVALID_INPUT');
    }
    const userLocation = body.location as { lat: number; lng: number } | undefined;
    const conversationHistory = (body.conversationHistory || []) as ChatMessage[];

    // 3. Intent Parsing
    const t1 = Date.now();
    const intent = await parseIntent(rawInput);
    traces.push({
      node: 'intentUnderstandingNode', step: 1, action: 'Parse intent',
      input: rawInput.substring(0, 100), output: JSON.stringify(intent).substring(0, 200),
      reason: `Detected: ${intent.serviceType || '?'} in ${intent.area || '?'}`,
      status: 'success', duration_ms: Date.now() - t1,
    });

    // 4. Check if this is a conversational message (not a service request)
    if (isConversationalMessage(intent)) {
      const t2 = Date.now();
      const chatResponse = await generateChatResponse(rawInput, conversationHistory);
      traces.push({
        node: 'conversationNode', step: 2, action: 'Generate conversational response',
        input: rawInput.substring(0, 100),
        output: chatResponse.message.substring(0, 200),
        reason: 'No service request detected — responding conversationally via Groq LLM',
        status: 'success', duration_ms: Date.now() - t2,
      });

      await persistTraces(traces, sessionId, user.id);

      return jsonResponse({
        status: 'conversation',
        message: chatResponse.message,
        suggestedActions: chatResponse.suggestedActions || [],
        total_duration_ms: Date.now() - startTime,
        traces,
      });
    }

    // 5. Partial service request — need clarification but with smart LLM response
    if (intent.missingFields.length > 0 && !intent.serviceType) {
      const t2 = Date.now();
      // Use LLM to generate a contextual clarification instead of hardcoded text
      const chatResponse = await generateChatResponse(
        rawInput,
        conversationHistory,
      );
      traces.push({
        node: 'clarificationNode', step: 2, action: 'Smart clarification',
        input: intent.missingFields.join(', '),
        output: chatResponse.message.substring(0, 200),
        reason: `Missing: ${intent.missingFields.join(', ')} — using LLM for natural clarification`,
        status: 'success', duration_ms: Date.now() - t2,
      });

      await persistTraces(traces, sessionId, user.id);

      return jsonResponse({
        status: 'clarification_needed',
        clarificationQuestion: chatResponse.message,
        suggestedActions: chatResponse.suggestedActions || [],
        traces,
      });
    }

    // 6. We have at least a service type — generate smart clarification for missing fields
    if (intent.missingFields.length > 0) {
      traces.push({
        node: 'clarificationNode', step: 2, action: 'Need clarification',
        input: intent.missingFields.join(', '), output: 'Asking user',
        reason: `Have service: ${intent.serviceType}, missing: ${intent.missingFields.join(', ')}`,
        status: 'success', duration_ms: 0,
      });

      await persistTraces(traces, sessionId, user.id);

      return jsonResponse({
        status: 'clarification_needed',
        clarificationQuestion: generateSmartClarification(intent),
        suggestedActions: generateSlotSuggestions(intent),
        traces,
      });
    }

    // 7. Resolve date
    const targetDate = resolveDate(intent.requestedDate);

    // 8. Geocode location — use raw locationText for best Google Maps resolution
    const t2 = Date.now();
    const locationQuery = intent.locationText || intent.area || intent.city || 'Pakistan';
    const cityHint = intent.city || 'Pakistan';
    const geo = await geocode(locationQuery, cityHint);
    const lat = userLocation?.lat || geo.latitude;
    const lng = userLocation?.lng || geo.longitude;
    traces.push({
      node: 'locationResolutionNode', step: 3, action: 'Geocode area',
      input: locationQuery,
      output: `${lat.toFixed(4)}, ${lng.toFixed(4)} (${geo.source}) → ${geo.formattedAddress}`,
      reason: `Resolved "${locationQuery}" via ${geo.source}`, status: 'success', duration_ms: Date.now() - t2,
    });

    // 9. Provider discovery
    const t3 = Date.now();
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: providers } = await admin
      .from('providers')
      .select(`id, business_name, category_id, city, area, address,
        latitude, longitude, rating, completed_jobs, verified,
        response_time_minutes, price_min, price_max, status,
        trust_score, profile_image_url,
        service_categories!inner(name, slug)`)
      .eq('status', 'available')
      .eq('service_categories.name', intent.serviceType || '')
      .limit(10);

    traces.push({
      node: 'providerDiscoveryNode', step: 4, action: 'Search providers',
      input: intent.serviceType || '?',
      output: `Found ${providers?.length || 0} providers`,
      reason: `Query: ${intent.serviceType} in ${intent.city}`,
      status: providers?.length ? 'success' : 'failure', duration_ms: Date.now() - t3,
    });

    if (!providers || providers.length === 0) {
      await persistTraces(traces, sessionId, user.id);
      return jsonResponse({
        status: 'completed',
        providers: [],
        error: `Filhaal ${intent.serviceType || 'service'} providers nahi mile ${intent.area || intent.city || 'is area'} mein. Koi doosra area ya service try karein! 🔍`,
        suggestedActions: [
          'Doosra area try karein',
          'Doosri service try karein',
          'See all services',
        ],
        traces,
      });
    }

    // 10. Distance calculation
    const t4 = Date.now();
    const distances = await calculateDistances(lat, lng,
      providers.map((p: Record<string, unknown>) => ({
        id: p.id as string,
        lat: (p.latitude as number) || lat,
        lng: (p.longitude as number) || lng,
      })),
    );
    const distMap = Object.fromEntries(distances.map(d => [d.id, d]));
    traces.push({
      node: 'distanceCalculationNode', step: 5, action: 'Calculate distances',
      input: `${providers.length} providers`,
      output: `Source: ${distances[0]?.source || 'haversine'}`,
      reason: 'Distance to each provider from user location',
      status: 'success', duration_ms: Date.now() - t4,
    });

    // 11. Check available slots
    const t5 = Date.now();
    const slotResults: Record<string, { id: string; start_time: string; end_time: string }[]> = {};
    for (const p of providers) {
      const { data: slots } = await admin
        .from('availability_slots')
        .select('id, start_time, end_time')
        .eq('provider_id', p.id as string)
        .eq('slot_date', targetDate)
        .eq('status', 'available')
        .order('start_time')
        .limit(5);
      slotResults[p.id as string] = (slots || []) as { id: string; start_time: string; end_time: string }[];
    }

    // 12. Rank
    const t6 = Date.now();
    const ranked = rankProviders(
      providers.map((p: Record<string, unknown>) => ({
        id: p.id as string,
        businessName: p.business_name as string,
        rating: Number(p.rating) || 0,
        completedJobs: Number(p.completed_jobs) || 0,
        verified: Boolean(p.verified),
        trustScore: Number(p.trust_score) || 0,
        distanceKm: distMap[p.id as string]?.distanceKm || 99,
        availableSlotCount: slotResults[p.id as string]?.length || 0,
        sameArea: (p.area as string || '').toUpperCase() === (intent.area || '').toUpperCase(),
      })),
    );
    traces.push({
      node: 'rankingNode', step: 6, action: 'Rank providers',
      input: `${ranked.length} providers`,
      output: `Top: ${ranked[0]?.finalScore || 0}/100`,
      reason: 'Deterministic scoring: rating×0.3 + distance×0.25 + availability×0.25 + jobs×0.1 + verified×0.1',
      status: 'success', duration_ms: Date.now() - t6,
    });

    // 13. Build response
    const rankedProviders = ranked.map(r => {
      const p = providers.find((pr: Record<string, unknown>) => pr.id === r.id) as Record<string, unknown>;
      const dist = distMap[r.id];
      const slots = slotResults[r.id] || [];
      return {
        id: r.id,
        business_name: p.business_name,
        area: p.area,
        city: p.city,
        rating: Number(p.rating),
        completed_jobs: Number(p.completed_jobs),
        verified: Boolean(p.verified),
        trust_score: Number(p.trust_score),
        price_min: p.price_min,
        price_max: p.price_max,
        profile_image_url: p.profile_image_url,
        response_time_minutes: p.response_time_minutes,
        distance_km: dist?.distanceKm || 0,
        distance_text: dist?.distanceText || '?',
        final_score: r.finalScore,
        ranking_scores: {
          rating: r.ratingScore, distance: r.distanceScore,
          availability: r.availabilityScore, completedJobs: r.completedJobsScore,
          verification: r.verificationScore,
        },
        available_slots: slots.map(s => ({ id: s.id, start_time: s.start_time, end_time: s.end_time })),
      };
    });

    // 14. Persist traces
    await persistTraces(traces, sessionId, user.id);

    return jsonResponse({
      status: 'completed',
      sessionId,
      intent: {
        serviceType: intent.serviceType, area: intent.area, city: intent.city,
        requestedDate: targetDate, requestedTime: intent.requestedTime,
        language: intent.language, urgency: intent.urgency,
      },
      providers: rankedProviders,
      total_duration_ms: Date.now() - startTime,
      traces,
    });
  } catch (e) {
    console.error(`[Ustad G] Orchestration error: ${(e as Error).message}`);
    return errorResponse('Service temporarily unavailable. Please try again.', 500, 'INTERNAL_ERROR');
  }
});

// ── Helpers ──

function resolveDate(dateStr: string | null): string {
  const today = new Date();
  if (!dateStr || dateStr === 'today') return fmt(today);
  if (dateStr === 'tomorrow') { today.setDate(today.getDate() + 1); return fmt(today); }
  if (dateStr === 'parso') { today.setDate(today.getDate() + 2); return fmt(today); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  today.setDate(today.getDate() + 1); return fmt(today);
}

function fmt(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Generate smart, contextual clarification based on what we already know.
 */
function generateSmartClarification(intent: {
  serviceType: string | null;
  area: string | null;
  requestedTime: string | null;
  requestedDate: string | null;
  missingFields: string[];
  language: string;
}): string {
  const missing = intent.missingFields;
  const lang = intent.language;

  // We already have service type — ask for what's missing
  if (intent.serviceType && missing.includes('location')) {
    if (lang === 'roman_urdu') {
      return `${intent.serviceType} ke liye — aap kis area mein hain? Map se select karein ya area ka naam likhein 📍`;
    }
    return `Great, ${intent.serviceType}! Which area are you in? You can select from the map or type your area name 📍`;
  }

  if (intent.serviceType && intent.area && missing.includes('time')) {
    if (lang === 'roman_urdu') {
      return `${intent.serviceType} ${intent.area} ke liye — kab chahiye? Aaj, kal, ya koi specific time? ⏰`;
    }
    return `${intent.serviceType} in ${intent.area} — when do you need it? Today, tomorrow, or a specific time? ⏰`;
  }

  // Fallback — ask only for what's actually missing
  const missingLabels = missing.map(f => {
    if (f === 'location') return 'location (area/city)';
    if (f === 'time') return 'timing';
    if (f === 'serviceType') return 'service type';
    return f;
  });
  if (lang === 'roman_urdu') {
    return `Thori aur detail chahiye — ${missingLabels.join(' aur ')} batayein? 🤔`;
  }
  return `I need a bit more info — could you share your ${missingLabels.join(' and ')}? 🤔`;
}

/**
 * Generate suggested quick-action buttons based on partial intent.
 */
function generateSlotSuggestions(intent: {
  serviceType: string | null;
  area: string | null;
  missingFields: string[];
}): string[] {
  if (intent.serviceType && !intent.area) {
    // Location is missing — suggest using the map, not hardcoded areas
    return ['📍 Select from Map'];
  }
  if (intent.serviceType && intent.area) {
    return ['Aaj subah', 'Aaj shaam', 'Kal subah', 'Kal dopahar'];
  }
  // Service missing — will be populated by the client from DB
  return [];
}

async function persistTraces(traces: Record<string, unknown>[], sessionId: string, userId: string) {
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const rows = traces.map((t) => ({
      session_id: sessionId, user_id: userId, agent_name: 'ustad-g-agent',
      node_name: t.node as string, action: t.action as string,
      input: { summary: t.input }, output: { summary: t.output },
      decision_reason: t.reason as string, status: t.status as string,
    }));
    await admin.from('agent_traces').insert(rows);
  } catch (e) {
    console.error(`[Ustad G] Trace persist error: ${(e as Error).message}`);
  }
}
