import { timingSafeEqualStr } from '../_shared/notifications.ts';
import { createAdminClient, handleEdgeError, jsonResponse } from '../_shared/supabase.ts';

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Webhook de confirmation CinetPay (Wave, Orange Money, MTN MoMo, Moov Money).
 * Sécurité :
 * 1. Vérification HMAC-SHA256 en temps constant (en-tête x-token).
 * 2. Revérification serveur-à-serveur auprès de l'API officielle CinetPay /v2/payment/check.
 * 3. Règlement atomique et idempotent dans le grand livre via settle_cinetpay_payment().
 */
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Méthode non autorisée.' }, 405);
  }

  try {
    const secret = Deno.env.get('CINETPAY_WEBHOOK_SECRET');
    const apiKey = Deno.env.get('CINETPAY_API_KEY');
    const siteId = Deno.env.get('CINETPAY_SITE_ID');
    if (!secret || !apiKey || !siteId) {
      throw new Error('SERVER_CONFIG_ERROR');
    }

    const rawBody = await req.text();
    const receivedToken = (req.headers.get('x-token') ?? '').trim().toLowerCase();

    // 1. Vérification cryptographique HMAC-SHA256 en temps constant
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const expectedSig = toHex(
      await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody)),
    );
    if (!timingSafeEqualStr(receivedToken, expectedSig)) {
      return jsonResponse({ error: 'Signature webhook invalide.' }, 401);
    }

    const payload = JSON.parse(rawBody) as { cpm_trans_id?: string };
    const providerRef = String(payload.cpm_trans_id ?? '').trim();
    if (!providerRef || providerRef.length > 120) {
      return jsonResponse({ error: 'Référence transaction manquante.' }, 400);
    }

    // 2. Revérification indépendante auprès de l'API CinetPay
    const verifyRes = await fetch('https://api-checkout.cinetpay.com/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: providerRef,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!verifyRes.ok) {
      return jsonResponse({ error: 'Vérification CinetPay indisponible.' }, 502);
    }

    const checkJson = (await verifyRes.json()) as {
      code?: string;
      data?: { status?: string; amount?: number | string };
    };
    const isAccepted = checkJson.code === '00' && checkJson.data?.status === 'ACCEPTED';
    const verifiedAmount = Math.round(Number(checkJson.data?.amount ?? 0));

    const admin = createAdminClient();
    if (!isAccepted) {
      await admin
        .from('payments')
        .update({ status: 'failed', raw: { webhook_check: checkJson } })
        .eq('provider_ref', providerRef)
        .eq('status', 'pending');
      return jsonResponse({ error: 'Paiement non confirmé par CinetPay.' }, 400);
    }

    // 3. Règlement atomique + écritures grand livre idempotentes (order_payment / wallet_topup / cod_settlement)
    const { data, error } = await admin.rpc('settle_cinetpay_payment', {
      p_provider_ref: providerRef,
      p_verified_amount: verifiedAmount,
      p_raw: checkJson,
    });

    if (error || !data || typeof data !== 'object') {
      return jsonResponse({ error: 'Erreur lors du règlement comptable.' }, 500);
    }

    const result = data as { ok?: boolean; code?: string; idempotent?: boolean };
    if (!result.ok) {
      const status = result.code === 'NOT_FOUND' ? 404 : 400;
      return jsonResponse({ error: 'Paiement introuvable ou montant discordant.' }, status);
    }

    return jsonResponse({ ok: true, idempotent: Boolean(result.idempotent) }, 200);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
