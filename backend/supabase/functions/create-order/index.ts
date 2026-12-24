import { sendTwilioSms } from '../_shared/notifications.ts';
import { computeRouteDistance } from '../_shared/routes.ts';
import { createOrderBodySchema } from '../_shared/schemas.ts';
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
    const allowed = await enforceRateLimit(`create-order:${user.id}`, 10, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de créations de commandes. Patientez 1 minute.' }, 429, req);
    }

    const parsed = createOrderBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Données de commande invalides.' }, 400, req);
    }

    const body = parsed.data;
    const admin = createAdminClient();

    // Calcul de distance routière vérifié côté serveur (Google Routes + cache 24 h ou repli Haversine)
    const route = await computeRouteDistance(
      body.stops.map((s) => s.point),
      body.vehicleType,
      admin,
    );
    const serverDistanceMeters = Math.max(route.distanceMeters, body.distanceMeters);
    const serverDurationSeconds = route.durationSeconds || body.durationSeconds;

    const { data, error } = await userClient.rpc('create_and_dispatch_order', {
      p_vehicle: body.vehicleType,
      p_distance_m: serverDistanceMeters,
      p_duration_s: serverDurationSeconds,
      p_stops: body.stops,
      p_payment_method: body.paymentMethod,
      p_payer: body.payer,
      p_category: body.category,
      p_note: body.note ?? null,
      p_options: body.options ?? {},
      p_scheduled_at: body.scheduledAt ?? null,
    });

    if (error || !data || typeof data !== 'object') {
      return jsonResponse({ error: 'Création de la commande refusée.' }, 400, req);
    }

    const created = data as Record<string, unknown>;
    const recipientStop = body.stops[body.stops.length - 1];
    const deliveryCode = String(created.delivery_code ?? '');
    const publicRef = String(created.public_ref ?? '');

    // Envoi best-effort du code de confirmation 4 chiffres par SMS au destinataire (ne bloque jamais la commande)
    if (recipientStop?.contactPhone && deliveryCode) {
      void sendTwilioSms(
        recipientStop.contactPhone,
        `Nomax : votre colis #${publicRef} arrive bientôt. Communiquez le code ${deliveryCode} au livreur uniquement à la remise.`,
      );
    }

    return jsonResponse(
      {
        ...created,
        routeSource: route.source,
      },
      201,
      req,
    );
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
