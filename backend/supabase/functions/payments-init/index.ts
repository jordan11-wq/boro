import { paymentsInitBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

function normalizePaymentMethod(
  method: 'wave' | 'orange_money' | 'mtn_momo' | 'moov_money',
  providerLabel?: string,
): 'wave' | 'orange_money' | 'mtn_momo' | 'moov_money' {
  const label = (providerLabel ?? '').toLowerCase();
  if (label.includes('orange')) return 'orange_money';
  if (label.includes('mtn')) return 'mtn_momo';
  if (label.includes('moov')) return 'moov_money';
  if (label.includes('wave')) return 'wave';
  return method;
}

/**
 * Initie un paiement Mobile Money (Wave, Orange Money, MTN MoMo, Moov Money) via CinetPay.
 * - Pour order_payment : montant relu strictement en base depuis public.orders (jamais depuis le client).
 * - Pour wallet_topup / cod_settlement : borné entre 500 et 500 000 FCFA.
 */
Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`payments-init:${user.id}`, 10, 60);
    if (!allowed) {
      return jsonResponse(
        { error: 'Trop de tentatives de paiement. Patientez 1 minute.' },
        429,
        req,
      );
    }

    const parsed = paymentsInitBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Paramètres de paiement invalides.' }, 400, req);
    }

    const apiKey = Deno.env.get('CINETPAY_API_KEY')?.trim();
    const siteId = Deno.env.get('CINETPAY_SITE_ID')?.trim();
    const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
    if (!apiKey || !siteId || !supabaseUrl) {
      return jsonResponse(
        { error: 'Le paiement Mobile Money n’est pas encore activé sur cet environnement.' },
        503,
        req,
      );
    }

    const { purpose, orderId, amountFcfa: requestedAmount, paymentMethod, providerLabel, returnUrl } =
      parsed.data;
    const effectiveMethod = normalizePaymentMethod(paymentMethod, providerLabel);
    const admin = createAdminClient();

    let amountFcfa = requestedAmount ?? 0;
    let description = 'Recharge portefeuille FastLivrô';

    if (purpose === 'order_payment' && orderId) {
      const { data: order } = await admin
        .from('orders')
        .select('id, public_ref, client_id, price_fcfa, paid_at, status')
        .eq('id', orderId)
        .maybeSingle();

      if (!order || order.client_id !== user.id) {
        return jsonResponse({ error: 'Commande introuvable ou accès refusé.' }, 404, req);
      }
      if (order.paid_at) {
        return jsonResponse({ error: 'Cette commande est déjà réglée.' }, 409, req);
      }
      if (order.status === 'annule' || order.status === 'echec') {
        return jsonResponse({ error: 'Paiement impossible sur une commande clôturée.' }, 400, req);
      }
      amountFcfa = Number(order.price_fcfa);
      description = `Livraison FastLivrô #${order.public_ref}`;
    } else if (purpose === 'cod_settlement') {
      description = 'Reversement encaissement COD FastLivrô';
    }

    if (amountFcfa < 100 || amountFcfa > 500_000) {
      return jsonResponse({ error: 'Montant de paiement hors limites autorisées.' }, 400, req);
    }

    const { data: profile } = await admin
      .from('profiles')
      .select('full_name, phone')
      .eq('id', user.id)
      .maybeSingle();

    const providerRef = `BRP-${crypto.randomUUID().replace(/-/g, '').slice(0, 14).toUpperCase()}`;

    const { data: payment, error: insertErr } = await admin
      .from('payments')
      .insert({
        user_id: user.id,
        order_id: purpose === 'order_payment' ? (orderId ?? null) : null,
        provider: 'cinetpay',
        provider_ref: providerRef,
        payment_method: effectiveMethod,
        amount_fcfa: amountFcfa,
        status: 'pending',
        raw: { purpose, paymentMethod: effectiveMethod },
      })
      .select('id, provider_ref, amount_fcfa, status')
      .single();

    if (insertErr || !payment) {
      return jsonResponse({ error: 'Initialisation du paiement impossible.' }, 500, req);
    }

    const notifyUrl = `${supabaseUrl}/functions/v1/payments-webhook`;
    const safeReturnUrl = returnUrl ?? 'https://app.boro.ci/portefeuille';

    const cpRes = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: providerRef,
        amount: amountFcfa,
        currency: 'XOF',
        description,
        channels: 'MOBILE_MONEY',
        lang: 'fr',
        notify_url: notifyUrl,
        return_url: safeReturnUrl,
        customer_name: profile?.full_name || 'Client FastLivrô',
        customer_phone_number: profile?.phone || '+2250700000000',
        metadata: JSON.stringify({ paymentId: payment.id, purpose }),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const cpJson = (await cpRes.json().catch(() => ({}))) as {
      code?: string;
      data?: { payment_url?: string; payment_token?: string };
    };

    if (!cpRes.ok || cpJson.code !== '201' || !cpJson.data?.payment_url) {
      await admin
        .from('payments')
        .update({ status: 'failed', raw: { purpose, init_error: cpJson } })
        .eq('id', payment.id);
      return jsonResponse({ error: 'Passerelle Mobile Money temporairement indisponible.' }, 502, req);
    }

    await admin
      .from('payments')
      .update({
        raw: { purpose, payment_token: cpJson.data.payment_token ?? null },
      })
      .eq('id', payment.id);

    return jsonResponse(
      {
        paymentId: payment.id,
        providerRef: payment.provider_ref,
        amountFcfa: Number(payment.amount_fcfa),
        paymentUrl: cpJson.data.payment_url,
      },
      201,
      req,
    );
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
