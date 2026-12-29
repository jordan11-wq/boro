import { adminActionBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

type StaffPermission = 'super_admin' | 'dispatch' | 'support' | 'comptable';

function hasPermission(
  actual: string | null | undefined,
  required: StaffPermission,
): boolean {
  if (actual === 'super_admin') return true;
  return actual === required;
}

Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user, userClient } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`admin-action:${user.id}`, 60, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de requêtes administrateur. Patientez 1 minute.' }, 429, req);
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role, staff_permission')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || profile.role !== 'admin') {
      return jsonResponse({ error: 'Accès réservé aux administrateurs FastLivrô.' }, 403, req);
    }

    const parsed = adminActionBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres d’action administrateur invalides.' }, 400, req);
    }

    const payload = parsed.data;

    if (
      payload.action === 'validate_driver' ||
      payload.action === 'reject_driver' ||
      payload.action === 'suspend_driver'
    ) {
      if (!hasPermission(profile.staff_permission, 'dispatch')) {
        return jsonResponse({ error: 'Permission dispatch requise.' }, 403, req);
      }
      const status =
        payload.action === 'validate_driver'
          ? 'valide'
          : payload.action === 'reject_driver'
            ? 'refuse'
            : 'suspendu';

      const updateFields: Record<string, unknown> = {
        status,
        rejection_reason: payload.action === 'validate_driver' ? null : payload.reason,
      };
      if (status !== 'valide') {
        updateFields.is_online = false;
      }

      const { data, error } = await admin
        .from('drivers')
        .update(updateFields)
        .eq('id', payload.driverId)
        .select('*')
        .single();

      if (error || !data) {
        return jsonResponse({ error: 'Mise à jour du dossier livreur impossible.' }, 400, req);
      }
      return jsonResponse({ driver: data }, 200, req);
    }

    if (payload.action === 'assign_driver') {
      if (!hasPermission(profile.staff_permission, 'dispatch')) {
        return jsonResponse({ error: 'Permission dispatch requise.' }, 403, req);
      }

      const { data: driver } = await admin
        .from('drivers')
        .select('id, status')
        .eq('id', payload.driverId)
        .maybeSingle();
      if (!driver || driver.status !== 'valide') {
        return jsonResponse({ error: 'Seul un livreur validé peut être assigné.' }, 400, req);
      }

      const { data, error } = await admin
        .from('orders')
        .update({
          driver_id: payload.driverId,
          status: 'livreur_trouve',
          needs_manual: false,
          accepted_at: new Date().toISOString(),
        })
        .eq('id', payload.orderId)
        .in('status', ['en_attente', 'livreur_trouve'])
        .select('*')
        .single();

      if (error || !data) {
        return jsonResponse({ error: 'Attribution manuelle impossible pour cette commande.' }, 400, req);
      }

      await admin
        .from('offers')
        .update({ state: 'cancelled' })
        .eq('order_id', payload.orderId)
        .eq('state', 'pending');

      await admin.from('order_events').insert({
        order_id: payload.orderId,
        status: 'livreur_trouve',
        actor_id: user.id,
        actor_role: 'admin',
        note: 'Attribution manuelle par le dispatch FastLivrô',
      });

      return jsonResponse({ order: data }, 200, req);
    }

    if (payload.action === 'resolve_report') {
      if (!hasPermission(profile.staff_permission, 'support')) {
        return jsonResponse({ error: 'Permission support requise.' }, 403, req);
      }

      const { data, error } = await userClient.rpc('resolve_report_admin', {
        p_report_id: payload.reportId,
        p_resolution: payload.resolution,
        p_refund_fcfa: payload.refundFcfa,
      });

      if (error || !data) {
        return jsonResponse({ error: 'Clôture du signalement refusée.' }, 400, req);
      }
      return jsonResponse({ report: data }, 200, req);
    }

    if (payload.action === 'process_payout') {
      if (!hasPermission(profile.staff_permission, 'comptable')) {
        return jsonResponse({ error: 'Permission comptable requise.' }, 403, req);
      }

      const { data, error } = await userClient.rpc('process_payout_admin', {
        p_payout_id: payload.payoutId,
        p_status: payload.status,
        p_provider_ref: payload.providerRef ?? null,
        p_failure_reason: payload.failureReason ?? null,
      });

      if (error || !data) {
        return jsonResponse({ error: 'Traitement du retrait refusé.' }, 400, req);
      }
      return jsonResponse({ payout: data }, 200, req);
    }

    return jsonResponse({ error: 'Action administrateur inconnue.' }, 400, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
