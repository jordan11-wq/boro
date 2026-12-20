import { orderActionBodySchema } from '../_shared/schemas.ts';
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
    const allowed = await enforceRateLimit(`order-action:${user.id}`, 30, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop d’actions en peu de temps.' }, 429, req);
    }

    const parsed = orderActionBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Action sur commande invalide.' }, 400, req);
    }

    const body = parsed.data;
    if (body.action === 'cancel') {
      const { data, error } = await userClient.rpc('cancel_order', {
        p_order_id: body.orderId,
        p_reason: body.reason,
      });
      if (error) return jsonResponse({ error: 'Annulation impossible à ce stade.' }, 400, req);
      return jsonResponse({ order: data }, 200, req);
    }

    if (body.action === 'reassign') {
      const { data, error } = await userClient.rpc('reassign_driver', {
        p_order_id: body.orderId,
        p_reason: body.reason,
      });
      if (error) {
        return jsonResponse(
          { error: 'Changement de livreur impossible à ce stade de la course.' },
          400,
          req,
        );
      }
      const admin = createAdminClient();
      await admin.rpc('dispatch_order', { p_order_id: body.orderId, p_wave: 1 });
      return jsonResponse({ order: data }, 200, req);
    }

    const { data, error } = await userClient.rpc('transition_order', {
      p_order_id: body.orderId,
      p_to_status: body.toStatus,
      p_lat: body.lat ?? null,
      p_lng: body.lng ?? null,
      p_photo_path: body.photoPath ?? null,
      p_note: body.note ?? null,
      p_client_event_id: body.clientEventId ?? null,
    });

    if (error) return jsonResponse({ error: 'Transition de statut refusée.' }, 400, req);
    return jsonResponse({ order: data }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
