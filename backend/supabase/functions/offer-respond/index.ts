import { offerRespondBodySchema } from '../_shared/schemas.ts';
import {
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
    const allowed = await enforceRateLimit(`offer-respond:${user.id}`, 30, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de réponses en peu de temps.' }, 429, req);
    }

    const parsed = offerRespondBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres de réponse invalides.' }, 400, req);
    }

    const { offerId, decision } = parsed.data;
    if (decision === 'accept') {
      const { data, error } = await userClient.rpc('accept_offer', { p_offer_id: offerId });
      if (error) {
        return jsonResponse(
          { error: 'Cette course a déjà été prise ou n’est plus disponible.' },
          409,
          req,
        );
      }
      return jsonResponse({ state: 'accepted', order: data }, 200, req);
    }

    const { data, error } = await userClient.rpc('refuse_offer', { p_offer_id: offerId });
    if (error) return jsonResponse({ error: 'Refus de proposition impossible.' }, 400, req);
    return jsonResponse({ state: 'refused', offer: data }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
