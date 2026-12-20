import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export type RouteSource = 'google_routes' | 'openrouteservice' | 'haversine';

export interface RouteComputationResult {
  distanceMeters: number;
  durationSeconds: number;
  source: RouteSource;
  cached: boolean;
}

const EARTH_RADIUS_M = 6_371_000;
const ROAD_TORTUOSITY_FACTOR = 1.25;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineMeters(a: RoutePoint, b: RoutePoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function estimateFallbackRoute(points: readonly RoutePoint[], vehicleType: string): RouteComputationResult {
  let rawMeters = 0;
  for (let i = 1; i < points.length; i += 1) {
    rawMeters += haversineMeters(points[i - 1], points[i]);
  }
  const distanceMeters = Math.max(500, Math.round(rawMeters * ROAD_TORTUOSITY_FACTOR));
  // Vitesse moyenne urbaine Abidjan : moto ~26 km/h, autres véhicules ~20 km/h
  const speedMps = vehicleType === 'moto' ? 7.2 : 5.6;
  const durationSeconds = Math.max(180, Math.round(distanceMeters / speedMps));
  return { distanceMeters, durationSeconds, source: 'haversine', cached: false };
}

function buildCacheKey(points: readonly RoutePoint[], vehicleType: string): string {
  const mode = vehicleType === 'moto' ? 'TWO_WHEELER' : 'DRIVE';
  // Arrondi à 3 décimales (~110 m) pour maximiser le taux de hit cache sur Abidjan
  const coords = points.map((p) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');
  return `${mode}:${coords}`;
}

function parseGoogleDurationSeconds(rawDuration: string | undefined): number {
  if (!rawDuration) return 900;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(rawDuration.trim());
  if (!match) return 900;
  return Math.max(60, Math.round(Number(match[1])));
}

async function computeGoogleRoute(
  points: readonly RoutePoint[],
  vehicleType: string,
  apiKey: string,
): Promise<{ distanceMeters: number; durationSeconds: number } | null> {
  const origin = points[0];
  const destination = points[points.length - 1];
  const intermediates = points.slice(1, -1).map((p) => ({
    location: { latLng: { latitude: p.lat, longitude: p.lng } },
  }));

  const travelMode = vehicleType === 'moto' ? 'TWO_WHEELER' : 'DRIVE';
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
      destination: {
        location: { latLng: { latitude: destination.lat, longitude: destination.lng } },
      },
      ...(intermediates.length > 0 ? { intermediates } : {}),
      travelMode,
      routingPreference: 'TRAFFIC_AWARE',
      languageCode: 'fr-FR',
      units: 'METRIC',
    }),
    signal: AbortSignal.timeout(6_000),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    routes?: Array<{ distanceMeters?: number; duration?: string }>;
  };
  const best = json.routes?.[0];
  if (!best?.distanceMeters || best.distanceMeters < 100) return null;

  return {
    distanceMeters: Math.max(500, Math.round(best.distanceMeters)),
    durationSeconds: parseGoogleDurationSeconds(best.duration),
  };
}

/**
 * Alternative gratuite sans carte bancaire (OpenRouteService : 2 000 trajets/jour).
 */
async function computeOpenRouteService(
  points: readonly RoutePoint[],
  apiKey: string,
): Promise<{ distanceMeters: number; durationSeconds: number } | null> {
  const res = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/json', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: apiKey,
    },
    body: JSON.stringify({
      coordinates: points.map((p) => [p.lng, p.lat]),
    }),
    signal: AbortSignal.timeout(6_000),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    routes?: Array<{ summary?: { distance?: number; duration?: number } }>;
  };
  const summary = json.routes?.[0]?.summary;
  if (!summary?.distance || summary.distance < 100) return null;

  return {
    distanceMeters: Math.max(500, Math.round(summary.distance)),
    durationSeconds: Math.max(60, Math.round(summary.duration ?? 900)),
  };
}

/**
 * Calcule la distance et la durée d'un itinéraire (2 à 5 points) avec cache PostgreSQL 24 h :
 * 1. Google Routes API v2 si GOOGLE_ROUTES_API_KEY est définie
 * 2. OpenRouteService (gratuit sans CB) si OPENROUTESERVICE_API_KEY est définie
 * 3. Repli Haversine × 1,25 si aucune clé n'est configurée
 */
export async function computeRouteDistance(
  points: readonly RoutePoint[],
  vehicleType: string,
  adminClient: SupabaseClient,
): Promise<RouteComputationResult> {
  if (points.length < 2) {
    return { distanceMeters: 500, durationSeconds: 300, source: 'haversine', cached: false };
  }

  const cacheKey = buildCacheKey(points, vehicleType);
  const { data: cached } = await adminClient
    .from('route_cache')
    .select('distance_m, duration_s, source, expires_at')
    .eq('cache_key', cacheKey)
    .maybeSingle();

  if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
    const cachedSource: RouteSource =
      cached.source === 'google_routes' || cached.source === 'openrouteservice'
        ? cached.source
        : 'haversine';
    return {
      distanceMeters: Number(cached.distance_m),
      durationSeconds: Number(cached.duration_s),
      source: cachedSource,
      cached: true,
    };
  }

  const googleKey = Deno.env.get('GOOGLE_ROUTES_API_KEY')?.trim();
  const orsKey = Deno.env.get('OPENROUTESERVICE_API_KEY')?.trim();

  let computed: { distanceMeters: number; durationSeconds: number } | null = null;
  let source: RouteSource = 'haversine';

  try {
    if (googleKey) {
      computed = await computeGoogleRoute(points, vehicleType, googleKey);
      if (computed) source = 'google_routes';
    }
    if (!computed && orsKey) {
      computed = await computeOpenRouteService(points, orsKey);
      if (computed) source = 'openrouteservice';
    }
  } catch {
    computed = null;
  }

  if (!computed) {
    return estimateFallbackRoute(points, vehicleType);
  }

  const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
  await adminClient.from('route_cache').upsert({
    cache_key: cacheKey,
    distance_m: computed.distanceMeters,
    duration_s: computed.durationSeconds,
    source,
    expires_at: expiresAt,
  });

  return {
    distanceMeters: computed.distanceMeters,
    durationSeconds: computed.durationSeconds,
    source,
    cached: false,
  };
}
