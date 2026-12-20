import { sendFcmPush, sendTwilioSms, timingSafeEqualStr } from '../_shared/notifications.ts';
import { notifyBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
} from '../_shared/supabase.ts';

function isAuthorizedInternalRequest(req: Request): boolean {
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';
  const internalSecret = Deno.env.get('NOTIFY_INTERNAL_SECRET')?.trim() ?? '';

  const authHeader = (req.headers.get('Authorization') ?? '').trim();
  if (serviceRoleKey && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim();
    if (timingSafeEqualStr(bearer, serviceRoleKey)) {
      return true;
    }
  }

  const providedSecret = (req.headers.get('x-boro-internal-secret') ?? '').trim();
  if (internalSecret && providedSecret && timingSafeEqualStr(providedSecret, internalSecret)) {
    return true;
  }

  return false;
}

/**
 * Fonction interne serveur uniquement (pg_net / Edge Functions) pour push FCM v1 et SMS Twilio.
 * Jamais appelable par un client ou un livreur directement.
 */
Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    if (!isAuthorizedInternalRequest(req)) {
      return jsonResponse({ error: 'Accès interne non autorisé.' }, 401, req);
    }

    const parsed = notifyBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Charge de notification invalide.' }, 400, req);
    }

    const payload = parsed.data;

    if (payload.channel === 'sms') {
      const result = await sendTwilioSms(payload.toPhone, payload.message);
      return jsonResponse(result, result.ok || result.skipped ? 200 : 502, req);
    }

    const admin = createAdminClient();
    const { data: devices, error } = await admin
      .from('devices')
      .select('fcm_token')
      .in('user_id', payload.userIds);

    if (error) {
      return jsonResponse({ error: 'Lecture des appareils impossible.' }, 500, req);
    }

    const tokens = Array.from(
      new Set((devices ?? []).map((d) => String(d.fcm_token ?? '').trim()).filter(Boolean)),
    );
    const result = await sendFcmPush(tokens, {
      title: payload.title,
      body: payload.body,
      urgent: payload.urgent,
      data: payload.data,
    });

    return jsonResponse(result, result.ok || result.skipped ? 200 : 502, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
