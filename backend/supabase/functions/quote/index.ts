import { computeRouteDistance } from '../_shared/routes.ts';
import { quoteBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user, userClient } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`quote:${user.id}`, 30, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de demandes de devis. Réessayez dans une minute.' }, 429, req);
    }

    const parsed = quoteBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres de devis invalides.' }, 400, req);
    }

    const { vehicleType, distanceMeters: rawDistance, stops, options, at } = parsed.data;
    const admin = createAdminClient();

    let distanceMeters = rawDistance ?? 1000;
    let durationSeconds = Math.max(180, Math.round(distanceMeters / 6));
    let routeSource: 'google_routes' | 'openrouteservice' | 'haversine' | 'client' = 'client';
    let routeCached = false;

    if (stops && stops.length >= 2) {
      const route = await computeRouteDistance(stops, vehicleType, admin);
      distanceMeters = route.distanceMeters;
      durationSeconds = route.durationSeconds;
      routeSource = route.source;
      routeCached = route.cached;
    }

    const extraStopsFromRoute = stops && stops.length > 2 ? stops.length - 2 : undefined;
    const effectiveOptions = {
      ...(options ?? {}),
      ...(extraStopsFromRoute !== undefined ? { extraStops: extraStopsFromRoute } : {}),
    };

    const { data, error } = await userClient.rpc('compute_quote', {
      p_vehicle_code: vehicleType,
      p_distance_m: distanceMeters,
      p_options: effectiveOptions,
      p_at: at ?? null,
      p_driver_id: null,
    });

    if (error) {
      return jsonResponse({ error: 'Calcul du devis refusé pour ces paramètres.' }, 400, req);
    }

    return jsonResponse(
      {
        quote: data,
        distanceMeters,
        durationSeconds,
        routeSource,
        routeCached,
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      },
      200,
      req,
    );
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
