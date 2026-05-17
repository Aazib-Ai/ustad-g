/**
 * apps/supabase/functions/_shared/env.ts
 *
 * Server-side environment configuration for Supabase Edge Functions.
 *
 * SECURITY: This file accesses ALL server secrets.
 * It must ONLY be imported inside Edge Functions (Deno runtime).
 * It must NEVER be imported or bundled in the mobile app.
 *
 * Validates all required secrets on first access.
 * Groups variables by service for clarity.
 */

// ─── Types ───────────────────────────────────────────────────────────

export interface ServerEnv {
  // Supabase
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  jwtSecret: string;

  // LLM — Groq
  groqApiKey: string;
  groqModel: string;

  // LLM — NVIDIA NIM
  nvidiaNimApiKey: string;
  nvidiaNimBaseUrl: string;
  nvidiaNimModel: string;

  // Google Maps Platform
  googleMapsApiKey: string;
  googlePlacesApiKey: string;
  googleGeocodingApiKey: string;
  googleDistanceMatrixApiKey: string;

  // App
  appEnv: string;
}

// ─── Env Reader (Deno) ───────────────────────────────────────────────

function getEnv(name: string): string | undefined {
  // Supabase Edge Functions use Deno runtime
  return Deno.env.get(name);
}

function requireEnv(name: string, description: string): string {
  const value = getEnv(name);
  if (!value || value.trim() === '') {
    throw new Error(
      `❌ Missing required server secret: ${name} (${description})\n` +
      `   → Set it via: supabase secrets set ${name}=your_value\n` +
      `   → See .env.example for reference.`
    );
  }
  return value.trim();
}

function optionalEnv(name: string, defaultValue: string): string {
  const value = getEnv(name);
  return value && value.trim() !== '' ? value.trim() : defaultValue;
}

// ─── Validation ──────────────────────────────────────────────────────

/**
 * Validate ALL required server environment variables.
 * Collects all missing vars before throwing (not just the first).
 *
 * Call this at the top of every Edge Function:
 *   validateServerEnv();
 *
 * @throws Error with formatted list of all missing variables
 */
export function validateServerEnv(): void {
  const required: Array<{ name: string; description: string }> = [
    // Supabase
    { name: 'SUPABASE_URL', description: 'Supabase project URL' },
    { name: 'SUPABASE_SERVICE_ROLE_KEY', description: 'Service role key (bypasses RLS)' },

    // LLM Providers
    { name: 'GROQ_API_KEY', description: 'Groq LLM API key' },
    { name: 'NVIDIA_NIM_API_KEY', description: 'NVIDIA NIM API key' },

    // Google Maps
    { name: 'GOOGLE_MAPS_API_KEY', description: 'Google Maps server key' },
    { name: 'GOOGLE_GEOCODING_API_KEY', description: 'Google Geocoding API key' },
    { name: 'GOOGLE_DISTANCE_MATRIX_API_KEY', description: 'Google Distance Matrix API key' },
  ];

  const missing: string[] = [];

  for (const { name, description } of required) {
    const value = getEnv(name);
    if (!value || value.trim() === '') {
      missing.push(`  • ${name} — ${description}`);
    }
  }

  if (missing.length > 0) {
    const message =
      `\n` +
      `╔══════════════════════════════════════════════════════════════╗\n` +
      `║  ❌ MISSING SERVER ENVIRONMENT VARIABLES                     ║\n` +
      `╠══════════════════════════════════════════════════════════════╣\n` +
      `║                                                              ║\n` +
      missing.map((m) => `║ ${m.padEnd(61)}║`).join('\n') + '\n' +
      `║                                                              ║\n` +
      `║  Fix: supabase secrets set KEY1=val1 KEY2=val2 ...           ║\n` +
      `║  Ref: .env.example (Sections 2-5)                            ║\n` +
      `╚══════════════════════════════════════════════════════════════╝\n`;

    throw new Error(message);
  }
}

// ─── Server Env Object ───────────────────────────────────────────────

/**
 * Typed, validated server environment configuration.
 *
 * Usage in Edge Functions:
 *   import { serverEnv, validateServerEnv } from '../_shared/env.ts';
 *
 *   // At function start:
 *   validateServerEnv();
 *
 *   // Then use typed values:
 *   const response = await fetch(serverEnv.nvidiaNimBaseUrl, {
 *     headers: { Authorization: `Bearer ${serverEnv.nvidiaNimApiKey}` }
 *   });
 */
export const serverEnv: ServerEnv = {
  // Supabase
  get supabaseUrl() { return requireEnv('SUPABASE_URL', 'Supabase project URL'); },
  get supabaseServiceRoleKey() { return requireEnv('SUPABASE_SERVICE_ROLE_KEY', 'Bypasses RLS'); },
  get jwtSecret() { return requireEnv('JWT_SECRET', 'JWT signing secret'); },

  // LLM — Groq (fast intent parsing, chat)
  get groqApiKey() { return requireEnv('GROQ_API_KEY', 'Groq LLM API key'); },
  get groqModel() { return optionalEnv('GROQ_MODEL', 'llama-3.3-70b-versatile'); },

  // LLM — NVIDIA NIM (advanced reasoning)
  get nvidiaNimApiKey() { return requireEnv('NVIDIA_NIM_API_KEY', 'NVIDIA NIM API key'); },
  get nvidiaNimBaseUrl() { return optionalEnv('NVIDIA_NIM_BASE_URL', 'https://integrate.api.nvidia.com/v1'); },
  get nvidiaNimModel() { return optionalEnv('NVIDIA_NIM_MODEL', 'meta/llama-3.1-70b-instruct'); },

  // Google Maps Platform (server-restricted keys)
  get googleMapsApiKey() { return requireEnv('GOOGLE_MAPS_API_KEY', 'Server-restricted Maps key'); },
  get googlePlacesApiKey() { return optionalEnv('GOOGLE_PLACES_API_KEY', ''); },
  get googleGeocodingApiKey() { return requireEnv('GOOGLE_GEOCODING_API_KEY', 'Geocoding API key'); },
  get googleDistanceMatrixApiKey() { return requireEnv('GOOGLE_DISTANCE_MATRIX_API_KEY', 'Distance Matrix key'); },

  // App
  get appEnv() { return optionalEnv('APP_ENV', 'development'); },
};

// ─── Category Getters (for targeted validation) ──────────────────────

/** Get only Supabase-related env vars */
export function getSupabaseEnv() {
  return {
    url: serverEnv.supabaseUrl,
    serviceRoleKey: serverEnv.supabaseServiceRoleKey,
    jwtSecret: serverEnv.jwtSecret,
  };
}

/** Get only LLM provider env vars */
export function getLLMEnv() {
  return {
    groq: {
      apiKey: serverEnv.groqApiKey,
      model: serverEnv.groqModel,
    },
    nvidiaNim: {
      apiKey: serverEnv.nvidiaNimApiKey,
      baseUrl: serverEnv.nvidiaNimBaseUrl,
      model: serverEnv.nvidiaNimModel,
    },
  };
}

/** Get only Google Maps env vars */
export function getGoogleMapsEnv() {
  return {
    mapsKey: serverEnv.googleMapsApiKey,
    placesKey: serverEnv.googlePlacesApiKey,
    geocodingKey: serverEnv.googleGeocodingApiKey,
    distanceMatrixKey: serverEnv.googleDistanceMatrixApiKey,
  };
}
