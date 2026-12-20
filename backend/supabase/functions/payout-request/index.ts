import { payoutRequestBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

/**
 * Gestion des retraits Mobile Money (livreurs & vendeurs pro) :
 * - action 'request' (par défaut) : crée la demande et débite atomiquement le portefeuille (FOR UPDATE).
 * - action 'process' (comptable / super_admin) : marque 'envoye' ou 'echoue' (avec recrédit automatique).
 */
Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user, userClient } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`payout-request:${user.id}`, 10, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de demandes de retrait. Patientez 1 minute.' }, 429, req);
    }

    const rawBody = await parseJsonBody(req);
    const normalizedBody =
      rawBody && typeof rawBody === 'object' && !('action' in rawBody)
        ? { action: 'request', ...(rawBody as Record<string, unknown>) }
        : rawBody;

    const parsed = payoutRequestBodySchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres de retrait invalides.' }, 400, req);
    }

    const payload = parsed.data;

    if (payload.action === 'request') {
      const { data, error } = await userClient.rpc('create_payout_request', {
        p_amount_fcfa: payload.amountFcfa,
        p_momo_number: payload.momoNumber ?? null,
        p_momo_operator: payload.momoOperator ?? null,
      });

      if (error || !data) {
        return jsonResponse(
          { error: 'Demande de retrait refusée (vérifiez votre solde disponible).' },
          400,
          req,
        );
      }
      return jsonResponse({ payout: data }, 201, req);
    }

    // Traitement comptable (vérifie le rôle admin + staff_permission avant l'appel RPC)
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role, staff_permission')
      .eq('id', user.id)
      .maybeSingle();

    const allowedAdmin =
      profile?.role === 'admin' &&
      (profile.staff_permission === 'super_admin' || profile.staff_permission === 'comptable');
    if (!allowedAdmin) {
      return jsonResponse({ error: 'Permission comptable requise.' }, 403, req);
    }

    const { data, error } = await userClient.rpc('process_payout_admin', {
      p_payout_id: payload.payoutId,
      p_status: payload.status,
      p_provider_ref: payload.providerRef ?? null,
      p_failure_reason: payload.failureReason ?? null,
    });

    if (error || !data) {
      return jsonResponse({ error: 'Mise à jour du retrait impossible.' }, 400, req);
    }
    return jsonResponse({ payout: data }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
