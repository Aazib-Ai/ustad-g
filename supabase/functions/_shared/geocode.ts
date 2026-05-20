/**
 * _shared/geocode.ts — Geocoding with Google API + local fallback
 */

const ISLAMABAD_AREAS: Record<string, { lat: number; lng: number }> = {
  'G-13': { lat: 33.6310, lng: 72.9635 }, 'G-11': { lat: 33.6690, lng: 73.0028 },
  'G-10': { lat: 33.6772, lng: 73.0124 }, 'G-9':  { lat: 33.6847, lng: 73.0224 },
  'G-8':  { lat: 33.6940, lng: 73.0350 }, 'G-7':  { lat: 33.7020, lng: 73.0460 },
  'G-6':  { lat: 33.7100, lng: 73.0570 }, 'F-10': { lat: 33.6948, lng: 73.0120 },
  'F-11': { lat: 33.6810, lng: 73.0006 }, 'F-8':  { lat: 33.7100, lng: 73.0350 },
  'F-7':  { lat: 33.7180, lng: 73.0460 }, 'F-6':  { lat: 33.7260, lng: 73.0570 },
  'I-8':  { lat: 33.6660, lng: 73.0780 }, 'I-10': { lat: 33.6450, lng: 73.0600 },
  'E-11': { lat: 33.6960, lng: 72.9830 },
  'Blue Area':       { lat: 33.7100, lng: 73.0550 },
  'Bahria Town':     { lat: 33.5230, lng: 73.0940 },
  'DHA':             { lat: 33.5600, lng: 73.1150 },
  'Rawalpindi Saddar': { lat: 33.5990, lng: 73.0480 },
  'Satellite Town':  { lat: 33.6200, lng: 73.0700 },
};

export { ISLAMABAD_AREAS };

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  source: 'google' | 'local_lookup';
}

export async function geocode(area: string, city = 'Islamabad'): Promise<GeocodeResult> {
  try {
    const apiKey = Deno.env.get('GOOGLE_GEOCODING_API_KEY');
    if (!apiKey) throw new Error('No key');
    const query = `${area}, ${city}, Pakistan`;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status === 'OK' && data.results?.length > 0) {
      const r = data.results[0];
      return {
        latitude: r.geometry.location.lat,
        longitude: r.geometry.location.lng,
        formattedAddress: r.formatted_address,
        source: 'google',
      };
    }
  } catch (e) {
    console.warn(`[Ustad G] Geocoding failed: ${(e as Error).message}`);
  }
  return localFallback(area, city);
}

function localFallback(area: string, city: string): GeocodeResult {
  const normalized = area.toUpperCase().replace(/\s+/g, '');
  const match = Object.entries(ISLAMABAD_AREAS).find(
    ([k]) => k.toUpperCase().replace(/\s+/g, '') === normalized,
  );
  if (match) {
    return { latitude: match[1].lat, longitude: match[1].lng, formattedAddress: `${match[0]}, ${city}`, source: 'local_lookup' };
  }
  // No hardcoded default — return 0,0 so the caller can detect failure and ask user for location
  console.warn(`[Geocode] No coordinates found for "${area}, ${city}" — returning empty. Caller should ask user for location.`);
  return { latitude: 0, longitude: 0, formattedAddress: `${area}, ${city}`, source: 'local_lookup' };
}

export interface DistanceResult {
  id: string;
  distanceKm: number;
  distanceText: string;
  durationMinutes: number | null;
  source: 'google' | 'haversine';
}

export async function calculateDistances(
  originLat: number, originLng: number,
  destinations: { id: string; lat: number; lng: number }[],
): Promise<DistanceResult[]> {
  try {
    const apiKey = Deno.env.get('GOOGLE_DISTANCE_MATRIX_API_KEY');
    if (!apiKey) throw new Error('No key');
    const origins = `${originLat},${originLng}`;
    const dests = destinations.map(d => `${d.lat},${d.lng}`).join('|');
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origins}&destinations=${dests}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status === 'OK' && data.rows?.[0]?.elements) {
      return data.rows[0].elements.map(
        (el: { distance?: { value: number; text: string }; duration?: { value: number } }, i: number) => ({
          id: destinations[i].id,
          distanceKm: el.distance ? el.distance.value / 1000 : haversine(originLat, originLng, destinations[i].lat, destinations[i].lng),
          distanceText: el.distance?.text || `${haversine(originLat, originLng, destinations[i].lat, destinations[i].lng).toFixed(1)} km`,
          durationMinutes: el.duration ? Math.round(el.duration.value / 60) : null,
          source: 'google' as const,
        }),
      );
    }
  } catch (e) {
    console.warn(`[Ustad G] Distance Matrix failed: ${(e as Error).message}`);
  }
  return destinations.map(d => ({
    id: d.id,
    distanceKm: haversine(originLat, originLng, d.lat, d.lng),
    distanceText: `${haversine(originLat, originLng, d.lat, d.lng).toFixed(1)} km`,
    durationMinutes: null,
    source: 'haversine' as const,
  }));
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}
