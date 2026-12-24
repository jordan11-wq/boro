import { normalizePhoneE164, sendSms, timingSafeEqualStr } from '../_shared/notifications.ts';

interface SendSmsHookPayload {
  user?: {
    id?: string;
    phone?: string;
    phone_confirmed_at?: string | null;
  };
  sms?: {
    otp?: string;
  };
}

/**
 * Vérifie la signature Standard Webhooks envoyée par Supabase Auth Send SMS Hook.
 * Format secret Supabase : `v1,whsec_<base64>` (ou `whsec_<base64>`).
 */
async function verifyStandardWebhookSignature(
  req: Request,
  rawBody: string,
  hookSecret: string,
): Promise<boolean> {
  const msgId = req.headers.get('webhook-id')?.trim();
  const timestamp = req.headers.get('webhook-timestamp')?.trim();
  const signatureHeader = req.headers.get('webhook-signature')?.trim();
  if (!msgId || !timestamp || !signatureHeader) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
    return false;
  }

  const base64Secret = hookSecret.replace(/^v1,/, '').replace(/^whsec_/, '');
  let keyBytes: Uint8Array;
  try {
    const binary = atob(base64Secret);
    keyBytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      keyBytes[i] = binary.charCodeAt(i);
    }
  } catch {
    return false;
  }

  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const signedContent = `${msgId}.${timestamp}.${rawBody}`;
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedContent));
  const sigBytes = new Uint8Array(sigBuf);
  let binary = '';
  for (let i = 0; i < sigBytes.length; i += 1) {
    binary += String.fromCharCode(sigBytes[i]);
  }
  const expectedB64 = btoa(binary);

  const candidates = signatureHeader.split(' ');
  for (const candidate of candidates) {
    const [version, sig] = candidate.split(',');
    if (version === 'v1' && sig && timingSafeEqualStr(sig, expectedB64)) {
      return true;
    }
  }

  return false;
}

/**
 * Supabase Auth "Send SMS Hook" :
 * appelé automatiquement par Supabase Auth à chaque inscription / connexion téléphone (+225)
 * pour envoyer le code OTP à 6 chiffres via le fournisseur SMS CI/Afrique configuré
 * (Orange SMS API CI, Infobip, Termii, Africa's Talking ou Twilio).
 */
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: { message: 'Method not allowed' } }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const hookSecret = Deno.env.get('SEND_SMS_HOOK_SECRET')?.trim();
  if (!hookSecret) {
    return new Response(
      JSON.stringify({ error: { http_code: 500, message: 'SEND_SMS_HOOK_SECRET non configuré.' } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const rawBody = await req.text();
  const valid = await verifyStandardWebhookSignature(req, rawBody, hookSecret);
  if (!valid) {
    return new Response(
      JSON.stringify({ error: { http_code: 401, message: 'Signature webhook invalide.' } }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    );
  }

  let payload: SendSmsHookPayload;
  try {
    payload = JSON.parse(rawBody) as SendSmsHookPayload;
  } catch {
    return new Response(
      JSON.stringify({ error: { http_code: 400, message: 'Corps JSON invalide.' } }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const phone = payload.user?.phone?.trim();
  const otp = payload.sms?.otp?.trim();
  if (!phone || !otp) {
    return new Response(
      JSON.stringify({ error: { http_code: 400, message: 'Téléphone ou code OTP manquant.' } }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const message = `Bôrô : votre code de vérification est ${otp}. Valide 5 min. Ne le partagez pas.`;
  const result = await sendSms(phone, message);

  if (!result.ok) {
    return new Response(
      JSON.stringify({
        error: {
          http_code: 502,
          message: `Échec envoi SMS (${result.reason ?? 'PROVIDER_ERROR'}).`,
        },
      }),
      { status: 502, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Alerte SMS optionnelle vers le téléphone de l'administrateur lors d'une nouvelle inscription
  const rawAdminPhone = Deno.env.get('ADMIN_ALERT_PHONE')?.trim();
  if (rawAdminPhone && !payload.user?.phone_confirmed_at) {
    const normalizedUserPhone = normalizePhoneE164(phone);
    const normalizedAdminPhone = normalizePhoneE164(rawAdminPhone);
    if (normalizedUserPhone !== normalizedAdminPhone) {
      try {
        await sendSms(
          normalizedAdminPhone,
          `Bôrô Admin : nouvelle demande d'inscription de ${normalizedUserPhone}. Code OTP envoyé.`,
        );
      } catch {
        // Ne jamais bloquer l'envoi du code OTP utilisateur si l'alerte admin échoue
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, provider: result.provider, sid: result.sid }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
