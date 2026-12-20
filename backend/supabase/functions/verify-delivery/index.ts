import { verifyDeliveryBodySchema } from '../_shared/schemas.ts';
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
    const allowed = await enforceRateLimit(`verify-delivery:${user.id}`, 10, 300);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de tentatives de validation. Patientez 5 min.' }, 429, req);
    }

    const parsed = verifyDeliveryBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Code à 4 chiffres et photo requis.' }, 400, req);
    }

    const { orderId, code, photoPath, codConfirmed } = parsed.data;
    const { data, error } = await userClient.rpc('verify_delivery_code', {
      p_order_id: orderId,
      p_code: code,
      p_photo_path: photoPath,
      p_cod_confirmed: codConfirmed,
    });

    if (error) return jsonResponse({ error: 'Validation de la remise impossible.' }, 400, req);
    const result = data as { ok?: boolean; error?: string; attempts?: number } | null;
    if (!result?.ok) {
      return jsonResponse(
        { error: result?.error ?? 'Code de remise incorrect.', attempts: result?.attempts },
        400,
        req,
      );
    }

    return jsonResponse({ ok: true, order: result }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
