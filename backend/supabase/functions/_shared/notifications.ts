export interface SmsResult {
  ok: boolean;
  provider?: 'orange_ci' | 'infobip' | 'termii' | 'africastalking' | 'twilio';
  skipped?: boolean;
  sid?: string;
  reason?: string;
}

export interface PushPayload {
  title: string;
  body: string;
  urgent?: boolean;
  data?: Record<string, string>;
}

export interface PushResult {
  ok: boolean;
  skipped?: boolean;
  sent: number;
  failed: number;
  reason?: string;
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizePhoneE164(raw: string): string {
  const digits = raw.replace(/[^0-9+]/g, '');
  if (/^\+225[0-9]{10}$/.test(digits)) return digits;
  if (/^225[0-9]{10}$/.test(digits)) return `+${digits}`;
  if (/^[0-9]{10}$/.test(digits)) return `+225${digits}`;
  return digits.startsWith('+') ? digits : `+${digits}`;
}

/**
 * Orange SMS API Côte d'Ivoire (OAuth2 client_credentials -> SMS Messaging v1).
 */
async function sendOrangeCiSms(toPhone: string, message: string): Promise<SmsResult> {
  const clientId = Deno.env.get('ORANGE_SMS_CLIENT_ID')?.trim();
  const clientSecret = Deno.env.get('ORANGE_SMS_CLIENT_SECRET')?.trim();
  const senderAddress = Deno.env.get('ORANGE_SMS_SENDER_ADDRESS')?.trim(); // ex. tel:+2250700000000
  const senderName = Deno.env.get('ORANGE_SMS_SENDER_NAME')?.trim() || 'FastLivro';
  if (!clientId || !clientSecret || !senderAddress) {
    return { ok: false, skipped: true, reason: 'ORANGE_CI_NOT_CONFIGURED' };
  }

  try {
    const tokenRes = await fetch('https://api.orange.com/oauth/v3/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(8_000),
    });
    if (!tokenRes.ok) {
      return { ok: false, provider: 'orange_ci', reason: `ORANGE_TOKEN_HTTP_${tokenRes.status}` };
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return { ok: false, provider: 'orange_ci', reason: 'ORANGE_TOKEN_MISSING' };
    }

    const encodedSender = encodeURIComponent(senderAddress);
    const res = await fetch(
      `https://api.orange.com/smsmessaging/v1/outbound/${encodedSender}/requests`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          outboundSMSMessageRequest: {
            address: `tel:${toPhone}`,
            senderAddress,
            senderName,
            outboundSMSTextMessage: { message },
          },
        }),
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!res.ok) {
      return { ok: false, provider: 'orange_ci', reason: `ORANGE_SMS_HTTP_${res.status}` };
    }
    const json = (await res.json()) as {
      outboundSMSMessageRequest?: { resourceURL?: string };
    };
    return {
      ok: true,
      provider: 'orange_ci',
      sid: json.outboundSMSMessageRequest?.resourceURL,
    };
  } catch {
    return { ok: false, provider: 'orange_ci', reason: 'ORANGE_CI_NETWORK_ERROR' };
  }
}

/**
 * Infobip SMS API (forte délivrabilité Côte d'Ivoire / Afrique de l'Ouest).
 */
async function sendInfobipSms(toPhone: string, message: string): Promise<SmsResult> {
  const rawBaseUrl = Deno.env.get('INFOBIP_BASE_URL')?.trim().replace(/\/+$/, '');
  const apiKey = Deno.env.get('INFOBIP_API_KEY')?.trim();
  const sender = Deno.env.get('INFOBIP_SENDER')?.trim() || 'ServiceSMS';
  if (!rawBaseUrl || !apiKey) {
    return { ok: false, skipped: true, reason: 'INFOBIP_NOT_CONFIGURED' };
  }
  const baseUrl = /^https?:\/\//i.test(rawBaseUrl) ? rawBaseUrl : `https://${rawBaseUrl}`;

  try {
    const res = await fetch(`${baseUrl}/sms/2/text/advanced`, {
      method: 'POST',
      headers: {
        Authorization: `App ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            from: sender,
            destinations: [{ to: toPhone.replace(/^\+/, '') }],
            text: message,
          },
        ],
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { ok: false, provider: 'infobip', reason: `INFOBIP_HTTP_${res.status}` };
    }
    const json = (await res.json()) as { messages?: Array<{ messageId?: string }> };
    return { ok: true, provider: 'infobip', sid: json.messages?.[0]?.messageId };
  } catch {
    return { ok: false, provider: 'infobip', reason: 'INFOBIP_NETWORK_ERROR' };
  }
}

/**
 * Termii SMS API (Afrique de l'Ouest).
 */
async function sendTermiiSms(toPhone: string, message: string): Promise<SmsResult> {
  const apiKey = Deno.env.get('TERMII_API_KEY')?.trim();
  const sender = Deno.env.get('TERMII_SENDER_ID')?.trim() || 'FastLivro';
  if (!apiKey) {
    return { ok: false, skipped: true, reason: 'TERMII_NOT_CONFIGURED' };
  }

  try {
    const res = await fetch('https://api.ng.termii.com/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: toPhone.replace(/^\+/, ''),
        from: sender,
        sms: message,
        type: 'plain',
        channel: 'generic',
        api_key: apiKey,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { ok: false, provider: 'termii', reason: `TERMII_HTTP_${res.status}` };
    }
    const json = (await res.json()) as { message_id?: string };
    return { ok: true, provider: 'termii', sid: json.message_id };
  } catch {
    return { ok: false, provider: 'termii', reason: 'TERMII_NETWORK_ERROR' };
  }
}

/**
 * Africa's Talking SMS API.
 */
async function sendAfricasTalkingSms(toPhone: string, message: string): Promise<SmsResult> {
  const apiKey = Deno.env.get('AFRICASTALKING_API_KEY')?.trim();
  const username = Deno.env.get('AFRICASTALKING_USERNAME')?.trim();
  const sender = Deno.env.get('AFRICASTALKING_SENDER_ID')?.trim();
  if (!apiKey || !username) {
    return { ok: false, skipped: true, reason: 'AFRICASTALKING_NOT_CONFIGURED' };
  }

  try {
    const params = new URLSearchParams({
      username,
      to: toPhone,
      message,
    });
    if (sender) params.set('from', sender);

    const res = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { ok: false, provider: 'africastalking', reason: `AT_HTTP_${res.status}` };
    }
    const json = (await res.json()) as {
      SMSMessageData?: { Recipients?: Array<{ messageId?: string }> };
    };
    return {
      ok: true,
      provider: 'africastalking',
      sid: json.SMSMessageData?.Recipients?.[0]?.messageId,
    };
  } catch {
    return { ok: false, provider: 'africastalking', reason: 'AT_NETWORK_ERROR' };
  }
}

/**
 * Envoie un SMS via Twilio REST API.
 * Dégradation propre si les secrets Twilio ne sont pas encore configurés.
 */
export async function sendTwilioSms(toPhone: string, message: string): Promise<SmsResult> {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID')?.trim();
  const token = Deno.env.get('TWILIO_AUTH_TOKEN')?.trim();
  const from = Deno.env.get('TWILIO_FROM_NUMBER')?.trim();
  if (!sid || !token || !from) {
    return { ok: false, skipped: true, reason: 'SMS_NOT_CONFIGURED' };
  }

  try {
    const body = new URLSearchParams({ To: toPhone, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      return { ok: false, provider: 'twilio', reason: `TWILIO_HTTP_${res.status}` };
    }
    const json = (await res.json()) as { sid?: string };
    return { ok: true, provider: 'twilio', sid: json.sid };
  } catch {
    return { ok: false, provider: 'twilio', reason: 'TWILIO_NETWORK_ERROR' };
  }
}

/**
 * Routeur SMS multi-fournisseurs Côte d'Ivoire / Afrique :
 * essaie dans l'ordre le fournisseur explicitement choisi par `SMS_PROVIDER`
 * (`orange_ci` | `infobip` | `termii` | `africastalking` | `twilio`), ou détecte
 * automatiquement le premier fournisseur configuré dans les secrets Supabase.
 */
export async function sendSms(toPhone: string, message: string): Promise<SmsResult> {
  const normalized = normalizePhoneE164(toPhone);
  const preferred = (Deno.env.get('SMS_PROVIDER')?.trim().toLowerCase() ?? '') as
    | ''
    | 'orange_ci'
    | 'infobip'
    | 'termii'
    | 'africastalking'
    | 'twilio';

  const senders: Record<
    'orange_ci' | 'infobip' | 'termii' | 'africastalking' | 'twilio',
    () => Promise<SmsResult>
  > = {
    orange_ci: () => sendOrangeCiSms(normalized, message),
    infobip: () => sendInfobipSms(normalized, message),
    termii: () => sendTermiiSms(normalized, message),
    africastalking: () => sendAfricasTalkingSms(normalized, message),
    twilio: () => sendTwilioSms(normalized, message),
  };

  if (preferred && preferred in senders) {
    return senders[preferred]();
  }

  const order: Array<keyof typeof senders> = [
    'orange_ci',
    'infobip',
    'termii',
    'africastalking',
    'twilio',
  ];

  let lastError: SmsResult | null = null;
  for (const key of order) {
    const res = await senders[key]();
    if (res.ok) return res;
    if (!res.skipped) lastError = res;
  }

  return lastError ?? { ok: false, skipped: true, reason: 'SMS_NOT_CONFIGURED' };
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

interface FcmServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

async function getGoogleAccessToken(sa: FcmServiceAccount): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );

  const signingInput = `${header}.${claimSet}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput),
  );
  const assertion = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    signal: AbortSignal.timeout(8_000),
  });

  if (!tokenRes.ok) return null;
  const json = (await tokenRes.json()) as { access_token?: string };
  return json.access_token ?? null;
}

/**
 * Envoie des notifications push Firebase Cloud Messaging HTTP v1 (canal haute priorité Android).
 * Dégradation propre si FCM_SERVICE_ACCOUNT_JSON n'est pas encore configuré.
 */
export async function sendFcmPush(
  tokens: readonly string[],
  payload: PushPayload,
): Promise<PushResult> {
  if (tokens.length === 0) {
    return { ok: true, sent: 0, failed: 0 };
  }

  const rawSa = Deno.env.get('FCM_SERVICE_ACCOUNT_JSON')?.trim();
  if (!rawSa) {
    return { ok: false, skipped: true, sent: 0, failed: 0, reason: 'FCM_NOT_CONFIGURED' };
  }

  let sa: FcmServiceAccount;
  try {
    sa = JSON.parse(rawSa) as FcmServiceAccount;
    if (!sa.project_id || !sa.client_email || !sa.private_key) {
      return { ok: false, skipped: true, sent: 0, failed: 0, reason: 'FCM_INVALID_CONFIG' };
    }
  } catch {
    return { ok: false, skipped: true, sent: 0, failed: 0, reason: 'FCM_INVALID_JSON' };
  }

  const accessToken = await getGoogleAccessToken(sa);
  if (!accessToken) {
    return { ok: false, sent: 0, failed: tokens.length, reason: 'FCM_TOKEN_ERROR' };
  }

  let sent = 0;
  let failed = 0;
  const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;

  await Promise.all(
    tokens.map(async (token) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: payload.title,
                body: payload.body,
              },
              data: {
                ...(payload.data ?? {}),
                urgent: payload.urgent ? 'true' : 'false',
                full_screen: payload.urgent ? 'true' : 'false',
              },
              android: {
                priority: 'HIGH',
                ttl: payload.urgent ? '25s' : '300s',
                notification: {
                  channel_id: payload.urgent ? 'boro_urgent_offers' : 'boro_updates',
                  sound: payload.urgent ? 'boro_ring' : 'default',
                },
              },
            },
          }),
          signal: AbortSignal.timeout(8_000),
        });
        if (res.ok) {
          sent += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }),
  );

  return { ok: failed === 0, sent, failed };
}
