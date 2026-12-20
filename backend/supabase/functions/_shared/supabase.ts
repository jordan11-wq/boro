import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://boro.ci',
  'https://app.boro.ci',
  'https://admin.boro.ci',
  'https://livreur.boro.ci',
  'https://localhost',
  'capacitor://localhost',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
];

function getAllowedOrigins(): Set<string> {
  const raw = Deno.env.get('ALLOWED_ORIGINS');
  const list = raw
    ? raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  return new Set(list);
}

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = origin && getAllowedOrigins().has(origin) ? origin : '';
  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': allowed } : {}),
    Vary: 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

export function jsonResponse(body: unknown, status = 200, req?: Request): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...(req ? getCorsHeaders(req) : {}),
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function handlePreflightOrMethod(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Méthode HTTP non autorisée.' }, 405, req);
  }
  return null;
}

export function createAdminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRoleKey) {
    throw new Error('SERVER_CONFIG_ERROR');
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createUserClient(req: Request): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!url || !anonKey) {
    throw new Error('SERVER_CONFIG_ERROR');
  }
  return createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireAuthUser(req: Request) {
  const userClient = createUserClient(req);
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) {
    throw new Error('UNAUTHORIZED');
  }
  return { user: data.user, userClient };
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc('check_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_s: windowSeconds,
  });
  if (error) {
    console.error('[boro-rate-limit-error]', error.message);
    return false;
  }
  return Boolean(data);
}

export async function parseJsonBody(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > 65_536) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('INVALID_JSON');
  }
}

export function handleEdgeError(err: unknown, req: Request): Response {
  const code = err instanceof Error ? err.message : '';
  if (code === 'UNAUTHORIZED') {
    return jsonResponse({ error: 'Authentification requise.' }, 401, req);
  }
  if (code === 'PAYLOAD_TOO_LARGE') {
    return jsonResponse({ error: 'Requête trop volumineuse.' }, 413, req);
  }
  if (code === 'INVALID_JSON') {
    return jsonResponse({ error: 'Corps JSON invalide.' }, 400, req);
  }
  console.error('[boro-edge-error]', err);
  return jsonResponse({ error: 'Erreur interne du service.' }, 500, req);
}
