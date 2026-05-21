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

// Major Pakistani cities — used as fallback when area is the city itself
const PAKISTAN_CITIES: Record<string, { lat: number; lng: number }> = {
  'Islamabad':    { lat: 33.6844, lng: 73.0479 },
  'Rawalpindi':   { lat: 33.5651, lng: 73.0169 },
  'Lahore':       { lat: 31.5204, lng: 74.3587 },
  'Karachi':      { lat: 24.8607, lng: 67.0011 },
  'Peshawar':     { lat: 34.0151, lng: 71.5249 },
  'Quetta':       { lat: 30.1798, lng: 66.9750 },
  'Multan':       { lat: 30.1575, lng: 71.5249 },
  'Faisalabad':   { lat: 31.4504, lng: 73.1350 },
  'Sargodha':     { lat: 32.0836, lng: 72.6711 },
  'Sialkot':      { lat: 32.4945, lng: 74.5229 },
  'Gujranwala':   { lat: 32.1877, lng: 74.1945 },
  'Hyderabad':    { lat: 25.3960, lng: 68.3578 },
  'Abbottabad':   { lat: 34.1463, lng: 73.2117 },
  'Sukkur':       { lat: 27.7052, lng: 68.8574 },
  'Larkana':      { lat: 27.5570, lng: 68.2150 },
  'Sheikhupura':  { lat: 31.7167, lng: 73.9850 },
  'Bahawalpur':   { lat: 29.3956, lng: 71.6722 },
  'Sahiwal':      { lat: 30.6682, lng: 73.1064 },
  'Okara':        { lat: 30.8138, lng: 73.4534 },
  // Lahore areas
  'Gulberg':      { lat: 31.5097, lng: 74.3476 },
  'DHA Lahore':   { lat: 31.4697, lng: 74.4097 },
  'Johar Town':   { lat: 31.4697, lng: 74.2728 },
  'Model Town':   { lat: 31.4768, lng: 74.3351 },
  'Bahria Town Lahore': { lat: 31.3616, lng: 74.1924 },
  // Karachi areas
  'Clifton':      { lat: 24.8138, lng: 67.0300 },
  'DHA Karachi':  { lat: 24.7955, lng: 67.0698 },
  'Nazimabad':    { lat: 24.9100, lng: 67.0250 },
  'PECHS':        { lat: 24.8740, lng: 67.0610 },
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
  const normalized = (s: string) => s.toUpperCase().replace(/\s+/g, '');

  // 1. Check Islamabad area lookup
  const islamabadMatch = Object.entries(ISLAMABAD_AREAS).find(
    ([k]) => normalized(k) === normalized(area),
  );
  if (islamabadMatch) {
    return { latitude: islamabadMatch[1].lat, longitude: islamabadMatch[1].lng, formattedAddress: `${islamabadMatch[0]}, ${city}`, source: 'local_lookup' };
  }

  // 2. Check Pakistan-wide city/area lookup
  const cityMatch = Object.entries(PAKISTAN_CITIES).find(
    ([k]) => normalized(k) === normalized(area),
  );
  if (cityMatch) {
    return { latitude: cityMatch[1].lat, longitude: cityMatch[1].lng, formattedAddress: `${cityMatch[0]}, Pakistan`, source: 'local_lookup' };
  }

  // 3. Try matching just the city hint
  const cityHintMatch = Object.entries(PAKISTAN_CITIES).find(
    ([k]) => normalized(k) === normalized(city),
  );
  if (cityHintMatch) {
    return { latitude: cityHintMatch[1].lat, longitude: cityHintMatch[1].lng, formattedAddress: `${area}, ${city}, Pakistan`, source: 'local_lookup' };
  }

  // 4. No match — return 0,0 so caller can detect failure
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
