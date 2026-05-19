/**
 * _shared/geocode.ts — Geocoding with Google API + local fallback
 */

const LAHORE_AREAS: Record<string, { lat: number; lng: number }> = {
  'Gulberg': { lat: 31.5204, lng: 74.3587 },
  'Johar Town': { lat: 31.4697, lng: 74.2728 },
  'DHA Phase 5': { lat: 31.4682, lng: 74.4258 },
  'Model Town': { lat: 31.4806, lng: 74.3239 },
  'Faisal Town': { lat: 31.4850, lng: 74.3050 },
  'Samanabad': { lat: 31.5367, lng: 74.3028 },
  'Iqbal Town': { lat: 31.5167, lng: 74.2833 },
  'Garhi Shahu': { lat: 31.5600, lng: 74.3500 },
  'Wapda Town': { lat: 31.4284, lng: 74.2584 },
  'Valencia': { lat: 31.4014, lng: 74.2558 },
  'Cavalry Ground': { lat: 31.5039, lng: 74.3725 },
  'Cantt': { lat: 31.5200, lng: 74.4000 },
  'Bahria Town': { lat: 31.3689, lng: 74.1874 },
  'Shadman': { lat: 31.5433, lng: 74.3314 },
};

export { LAHORE_AREAS };

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  source: 'google' | 'local_lookup';
}

export async function geocode(area: string, city = 'Lahore'): Promise<GeocodeResult> {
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
  const match = Object.entries(LAHORE_AREAS).find(
    ([k]) => k.toUpperCase().replace(/\s+/g, '') === normalized,
  );
  if (match) {
    return { latitude: match[1].lat, longitude: match[1].lng, formattedAddress: `${match[0]}, ${city}`, source: 'local_lookup' };
  }
  return { latitude: 31.5204, longitude: 74.3587, formattedAddress: `${area}, ${city}`, source: 'local_lookup' };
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
