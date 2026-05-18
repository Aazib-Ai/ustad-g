/**
 * google-maps/index.ts — Server-side Google Maps API proxy
 *
 * POST /google-maps
 * Body: { action: "geocode"|"reverse"|"distance", ...params }
 */

declare const Deno: any;

import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';
import { geocode, calculateDistances, ISLAMABAD_AREAS } from '../_shared/geocode.ts';

Deno.serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const user = await getUser(req);
  if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

  try {
    const body = await req.json();
    const action = body.action as string;

    switch (action) {
      case 'geocode': {
        const area = body.area as string;
        const city = (body.city as string) || 'Islamabad';
        if (!area) return errorResponse('area is required');
        const result = await geocode(area, city);
        return jsonResponse(result);
      }

      case 'reverse': {
        const lat = body.lat as number;
        const lng = body.lng as number;
        if (!lat || !lng) return errorResponse('lat and lng are required');
        const apiKey = Deno.env.get('GOOGLE_GEOCODING_API_KEY');
        if (!apiKey) return jsonResponse({ address: 'Islamabad, Pakistan', source: 'fallback' });
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.status === 'OK' && data.results?.length > 0) {
          return jsonResponse({
            address: data.results[0].formatted_address,
            components: data.results[0].address_components,
            source: 'google',
          });
        }
        return jsonResponse({ address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, source: 'fallback' });
      }

      case 'distance': {
        const { originLat, originLng, destinations } = body;
        if (!originLat || !originLng || !Array.isArray(destinations)) {
          return errorResponse('originLat, originLng, and destinations[] are required');
        }
        const results = await calculateDistances(originLat, originLng, destinations);
        return jsonResponse(results);
      }

      case 'areas': {
        // Return list of known Islamabad areas
        return jsonResponse(
          Object.entries(ISLAMABAD_AREAS).map(([name, coords]) => ({
            name, ...coords,
          })),
        );
      }

      default:
        return errorResponse(`Unknown action: ${action}. Use: geocode, reverse, distance, areas`);
    }
  } catch (e) {
    console.error(`[Ustad G] google-maps error: ${(e as Error).message}`);
    return errorResponse('Maps service error', 500, 'MAPS_ERROR');
  }
});
