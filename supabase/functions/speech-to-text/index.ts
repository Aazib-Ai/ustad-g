/**
 * speech-to-text/index.ts — Supabase Edge Function
 *
 * Accepts audio file upload (base64 body)
 * and transcribes it using Groq's Whisper API.
 *
 * POST /speech-to-text
 * Body (JSON): { audioBase64: string, mimeType?: string, language?: string }
 *
 * Returns: { transcript: string, language: string, duration_ms: number }
 *
 * SELF-CONTAINED: All helpers inlined for Dashboard deployment.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

// ─── CORS ────────────────────────────────────────────────────────
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function errorResponse(message: string, status = 400, code = 'BAD_REQUEST'): Response {
  return jsonResponse({ error: message, code, retryable: status >= 500 }, status);
}

// ─── AUTH ─────────────────────────────────────────────────────────
async function getUser(req: Request) {
  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const authHeader = req.headers.get('Authorization') || '';
  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  return user;
}

// ─── MAIN ─────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const user = await getUser(req);
  if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

  try {
    const body = await req.json();
    const audioBase64 = body.audioBase64 as string;
    const mimeType = (body.mimeType as string) || 'audio/m4a';
    const language = (body.language as string) || undefined;

    if (!audioBase64) {
      return errorResponse('audioBase64 is required', 400, 'MISSING_AUDIO');
    }

    // Decode base64 to binary
    const binaryStr = atob(audioBase64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    // Determine file extension from mime type
    const extMap: Record<string, string> = {
      'audio/m4a': 'm4a',
      'audio/mp4': 'm4a',
      'audio/x-m4a': 'm4a',
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/wav': 'wav',
      'audio/webm': 'webm',
      'audio/ogg': 'ogg',
    };
    const ext = extMap[mimeType] || 'm4a';

    // Build multipart form data for Groq Whisper API
    const formData = new FormData();
    const blob = new Blob([bytes], { type: mimeType });
    formData.append('file', blob, `recording.${ext}`);
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');
    
    if (language) {
      formData.append('language', language);
    }

    // Prompt in Roman Urdu to guide Whisper to output Latin script
    formData.append('prompt', 'Mujhe AC technician chahiye Gulberg mein. Plumber ko bulao Lahore mein. Electrician ki zaroorat hai kal subah. Cleaner chahiye DHA Phase 5 mein. Carpenter milega kya Bahria Town mein? Sargodha, Islamabad, Rawalpindi, Faisalabad, Johar Town, Model Town.');

    const apiKey = Deno.env.get('GROQ_API_KEY');
    if (!apiKey) {
      console.error('[STT] GROQ_API_KEY not set');
      return errorResponse('Speech service not configured', 500, 'CONFIG_ERROR');
    }

    const startTime = Date.now();

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: formData,
    });

    const whisperDuration = Date.now() - startTime;

    if (!res.ok) {
      const errBody = await res.text();
      console.error(`[STT] Groq Whisper error ${res.status}:`, errBody);
      return errorResponse(`Transcription failed (${res.status})`, 500, 'TRANSCRIPTION_ERROR');
    }

    const result = await res.json();
    let transcript = (result.text || '').trim();

    console.log(`[STT] Whisper raw (${whisperDuration}ms): "${transcript.substring(0, 150)}"`);

    // ── Deduplication: Whisper sometimes repeats the transcript ────
    // Check if the text is duplicated (a known Whisper hallucination)
    if (transcript.length > 20) {
      const mid = Math.floor(transcript.length / 2);
      // Try splitting at various points near the middle to find a clean sentence boundary
      for (let offset = -5; offset <= 5; offset++) {
        const splitPoint = mid + offset;
        if (splitPoint < 10 || splitPoint >= transcript.length - 10) continue;
        const firstHalf = transcript.substring(0, splitPoint).trim();
        const secondHalf = transcript.substring(splitPoint).trim();
        // Check for exact or near-exact duplication
        if (firstHalf === secondHalf) {
          console.log('[STT] Exact duplicate detected, removing repeat');
          transcript = firstHalf;
          break;
        }
        // Check if second half starts with same text (with possible punctuation difference)
        const normalized1 = firstHalf.replace(/[.,!?;:]+$/, '').trim().toLowerCase();
        const normalized2 = secondHalf.replace(/[.,!?;:]+$/, '').trim().toLowerCase();
        if (normalized1 === normalized2) {
          console.log('[STT] Normalized duplicate detected, removing repeat');
          transcript = firstHalf;
          break;
        }
      }
      // Also check if the transcript contains a period/sentence boundary repeat
      const sentences = transcript.split(/[.!?]\s*/);
      if (sentences.length >= 2) {
        const uniqueSentences: string[] = [];
        const seen = new Set<string>();
        for (const s of sentences) {
          const key = s.trim().toLowerCase();
          if (key.length > 5 && !seen.has(key)) {
            seen.add(key);
            uniqueSentences.push(s.trim());
          }
        }
        if (uniqueSentences.length < sentences.filter(s => s.trim()).length) {
          console.log('[STT] Sentence-level duplicate detected, deduplicating');
          transcript = uniqueSentences.join('. ');
        }
      }
    }

    // ── Post-process: convert Hindi/Urdu script to Roman Urdu ─────
    // Check if transcript contains non-Latin characters (Hindi, Urdu, Arabic script)
    const hasNonLatin = /[\u0600-\u06FF\u0900-\u097F\u0980-\u09FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(transcript);

    if (hasNonLatin && transcript.length > 0) {
      console.log('[STT] Non-Latin script detected, converting to Roman Urdu...');
      try {
        const llmRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              {
                role: 'system',
                content: 'You are a transliterator. Convert the given Hindi/Urdu text to Roman Urdu (Latin script). Keep English words as-is. Output ONLY the transliterated text, nothing else. No quotes, no explanation.',
              },
              {
                role: 'user',
                content: transcript,
              },
            ],
            temperature: 0,
            max_tokens: 300,
          }),
        });

        if (llmRes.ok) {
          const llmData = await llmRes.json();
          const romanized = llmData.choices?.[0]?.message?.content?.trim();
          if (romanized && romanized.length > 0) {
            console.log(`[STT] Romanized: "${romanized.substring(0, 100)}"`);
            transcript = romanized;
          }
        }
      } catch (e) {
        console.warn('[STT] Romanization failed, using original:', (e as Error).message);
        // Keep original transcript if romanization fails
      }
    }

    const totalDuration = Date.now() - startTime;
    console.log(`[STT] Final (${totalDuration}ms): "${transcript.substring(0, 80)}"`);

    return jsonResponse({
      transcript,
      language: result.language || 'auto',
      duration_ms: totalDuration,
      model: 'whisper-large-v3',
    });
  } catch (e) {
    console.error(`[STT] Error: ${(e as Error).message}`);
    return errorResponse('Speech transcription failed', 500, 'INTERNAL_ERROR');
  }
});
