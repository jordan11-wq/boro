import { finalizeOrderBodySchema } from '../_shared/schemas.ts';
import {
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

/**
 * Edge Function `finalize-order` :
 * Ajoute les minutes d'attente et arrêts supplémentaires survenus pendant la course,
 * fige le nouveau snapshot `price_breakdown`, applique la commission (et promos actives),
 * crédite/débite le portefeuille livreur et crée l'écriture COD vendeur.
 */
Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user, userClient } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`finalize-order:${user.id}`, 20, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de requêtes. Patientez 1 minute.' }, 429, req);
    }

    const parsed = finalizeOrderBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres de finalisation invalides.' }, 400, req);
    }

    const { orderId, waitingMinutes, addedStops } = parsed.data;
    const { data, error } = await userClient.rpc('finalize_order_price', {
      p_order_id: orderId,
      p_waiting_minutes: waitingMinutes,
      p_added_stops: addedStops,
    });

    if (error) {
      return jsonResponse({ error: error.message || 'Finalisation refusée.' }, 400, req);
    }

    return jsonResponse({ ok: true, finalized: data }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
