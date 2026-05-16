/**
 * packages/ai/tools/googleMapsTool.ts
 *
 * LangChain tool wrappers for Google Maps Platform APIs.
 * AGENTS.md Section 6: Server-side calls use server-restricted API keys inside Edge Functions only.
 *
 * Tools:
 *   - geocodeTool: Area name → lat/lng (Google Geocoding API)
 *   - distanceMatrixTool: Calculate distances between user & providers (Distance Matrix API)
 *
 * Fallbacks:
 *   - Geocoding fail → local area lookup table (known Islamabad sectors)
 *   - Distance Matrix fail → Haversine distance calculation
 */

import { z } from 'zod';

// ──────────────────────────────────────────────────
// Local Fallback: Known Islamabad Sector Coordinates
// ──────────────────────────────────────────────────

const ISLAMABAD_AREAS: Record<string, { lat: number; lng: number }> = {
  'G-13': { lat: 33.6310, lng: 72.9635 },
  'G-11': { lat: 33.6690, lng: 73.0028 },
  'G-10': { lat: 33.6772, lng: 73.0124 },
  'G-9':  { lat: 33.6847, lng: 73.0224 },
  'G-8':  { lat: 33.6940, lng: 73.0350 },
  'G-7':  { lat: 33.7020, lng: 73.0460 },
  'G-6':  { lat: 33.7100, lng: 73.0570 },
  'F-10': { lat: 33.6948, lng: 73.0120 },
  'F-11': { lat: 33.6810, lng: 73.0006 },
  'F-8':  { lat: 33.7100, lng: 73.0350 },
  'F-7':  { lat: 33.7180, lng: 73.0460 },
  'F-6':  { lat: 33.7260, lng: 73.0570 },
  'I-8':  { lat: 33.6660, lng: 73.0780 },
  'I-10': { lat: 33.6450, lng: 73.0600 },
  'E-11': { lat: 33.6960, lng: 72.9830 },
  'Blue Area':       { lat: 33.7100, lng: 73.0550 },
  'Bahria Town':     { lat: 33.5230, lng: 73.0940 },
  'DHA':             { lat: 33.5600, lng: 73.1150 },
  'Rawalpindi Saddar': { lat: 33.5990, lng: 73.0480 },
  'Satellite Town':  { lat: 33.6200, lng: 73.0700 },
};

// ──────────────────────────────────────────────────
// Geocode Tool
// ──────────────────────────────────────────────────

/** Input schema for geocoding */
export const GeocodeInputSchema = z.object({
  area: z.string().describe('Area or sector name, e.g. "G-13"'),
  city: z.string().default('Islamabad'),
});

/** Output schema for geocoding */
export const GeocodeOutputSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  formattedAddress: z.string(),
  source: z.enum(['google', 'local_lookup']),
});

export type GeocodeInput = z.infer<typeof GeocodeInputSchema>;
export type GeocodeOutput = z.infer<typeof GeocodeOutputSchema>;

/**
 * Geocode an area name to coordinates.
 * Falls back to local lookup table if Google API fails.
 */
export async function geocode(input: GeocodeInput): Promise<GeocodeOutput> {
  // Try Google Geocoding API first
  try {
    const apiKey = Deno.env.get('GOOGLE_GEOCODING_API_KEY');
    if (!apiKey) throw new Error('GOOGLE_GEOCODING_API_KEY not set');

    const query = `${input.area}, ${input.city}, Pakistan`;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results?.length > 0) {
      const result = data.results[0];
      return {
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng,
        formattedAddress: result.formatted_address,
        source: 'google',
      };
    }
  } catch (error) {
    console.warn(`[Ustad G] Google Geocoding failed: ${(error as Error).message}`);
  }

  // Fallback: Local area lookup table
  return geocodeLocalFallback(input.area, input.city);
}

/**
 * Local fallback geocoding for known Islamabad areas.
 */
function geocodeLocalFallback(area: string, city: string): GeocodeOutput {
  // Normalize area name (case-insensitive match)
  const normalized = area.toUpperCase().replace(/\s+/g, '');
  const match = Object.entries(ISLAMABAD_AREAS).find(([key]) =>
    key.toUpperCase().replace(/\s+/g, '') === normalized,
  );

  if (match) {
    return {
      latitude: match[1].lat,
      longitude: match[1].lng,
      formattedAddress: `${match[0]}, ${city}, Pakistan`,
      source: 'local_lookup',
    };
  }

  // Default to Islamabad center if area not found
  return {
    latitude: 33.6844,
    longitude: 73.0479,
    formattedAddress: `${area}, ${city}, Pakistan`,
    source: 'local_lookup',
  };
}

// ──────────────────────────────────────────────────
// Distance Matrix Tool
// ──────────────────────────────────────────────────

/** Input schema for distance calculation */
export const DistanceInputSchema = z.object({
  originLat: z.number(),
  originLng: z.number(),
  destinations: z.array(z.object({
    id: z.string(),
    lat: z.number(),
    lng: z.number(),
  })),
});

/** Output for a single distance result */
export const DistanceResultSchema = z.object({
  id: z.string(),
  distanceKm: z.number(),
  distanceText: z.string(),
  durationMinutes: z.number().nullable(),
  source: z.enum(['google', 'haversine']),
});

export type DistanceInput = z.infer<typeof DistanceInputSchema>;
export type DistanceResult = z.infer<typeof DistanceResultSchema>;

/**
 * Calculate distances from origin to multiple destinations.
 * Falls back to Haversine formula if Google API fails.
 */
export async function calculateDistances(
  input: DistanceInput,
): Promise<DistanceResult[]> {
  // Try Google Distance Matrix API
  try {
    const apiKey = Deno.env.get('GOOGLE_DISTANCE_MATRIX_API_KEY');
    if (!apiKey) throw new Error('GOOGLE_DISTANCE_MATRIX_API_KEY not set');

    const origins = `${input.originLat},${input.originLng}`;
    const destinations = input.destinations
      .map((d) => `${d.lat},${d.lng}`)
      .join('|');

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origins}&destinations=${destinations}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.rows?.[0]?.elements) {
      return data.rows[0].elements.map(
        (el: { distance?: { value: number; text: string }; duration?: { value: number } }, i: number) => ({
          id: input.destinations[i].id,
          distanceKm: el.distance
            ? el.distance.value / 1000
            : haversineDistance(input.originLat, input.originLng, input.destinations[i].lat, input.destinations[i].lng),
          distanceText: el.distance?.text || `${haversineDistance(input.originLat, input.originLng, input.destinations[i].lat, input.destinations[i].lng).toFixed(1)} km`,
          durationMinutes: el.duration ? Math.round(el.duration.value / 60) : null,
          source: 'google' as const,
        }),
      );
    }
  } catch (error) {
    console.warn(`[Ustad G] Google Distance Matrix failed: ${(error as Error).message}`);
  }

  // Fallback: Haversine calculation
  return input.destinations.map((dest) => {
    const km = haversineDistance(input.originLat, input.originLng, dest.lat, dest.lng);
    return {
      id: dest.id,
      distanceKm: km,
      distanceText: `${km.toFixed(1)} km`,
      durationMinutes: null,
      source: 'haversine' as const,
    };
  });
}

/**
 * Haversine distance formula — fallback for Google Distance Matrix.
 */
function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
