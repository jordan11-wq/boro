export interface SmsResult {
  ok: boolean;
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

/**
 * Envoie un SMS (code de remise 4 chiffres ou alerte critique) via Twilio REST API.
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
      return { ok: false, reason: `TWILIO_HTTP_${res.status}` };
    }
    const json = (await res.json()) as { sid?: string };
    return { ok: true, sid: json.sid };
  } catch {
    return { ok: false, reason: 'TWILIO_NETWORK_ERROR' };
  }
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
