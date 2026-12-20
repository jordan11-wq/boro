import { uploadUrlBodySchema } from '../_shared/schemas.ts';
import {
  createAdminClient,
  enforceRateLimit,
  handleEdgeError,
  handlePreflightOrMethod,
  jsonResponse,
  parseJsonBody,
  requireAuthUser,
} from '../_shared/supabase.ts';

const BUCKET_RULES: Record<
  'driver-docs' | 'order-photos' | 'avatars',
  { mimes: readonly string[]; maxBytes: number }
> = {
  'driver-docs': {
    mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    maxBytes: 5_242_880,
  },
  'order-photos': {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 3_145_728,
  },
  avatars: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 2_097_152,
  },
};

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

Deno.serve(async (req) => {
  const preflight = handlePreflightOrMethod(req);
  if (preflight) return preflight;

  try {
    const { user } = await requireAuthUser(req);
    const allowed = await enforceRateLimit(`upload-url:${user.id}`, 20, 60);
    if (!allowed) {
      return jsonResponse({ error: 'Trop de téléversements. Réessayez dans 1 minute.' }, 429, req);
    }

    const parsed = uploadUrlBodySchema.safeParse(await parseJsonBody(req));
    if (!parsed.success) {
      return jsonResponse({ error: 'Type, bucket ou taille de fichier non autorisé.' }, 400, req);
    }

    const { bucket, contentType, sizeBytes } = parsed.data;
    const rule = BUCKET_RULES[bucket];
    const ext = EXT_BY_MIME[contentType];
    if (!ext || !rule.mimes.includes(contentType) || sizeBytes > rule.maxBytes) {
      return jsonResponse({ error: 'Format ou taille de fichier refusé pour ce bucket.' }, 400, req);
    }

    // Nom de fichier généré côté serveur (empêche path traversal et spoofing d'extension)
    const objectPath = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const admin = createAdminClient();
    const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(objectPath);
    if (error || !data) {
      return jsonResponse({ error: 'Génération de l’URL d’envoi impossible.' }, 400, req);
    }

    return jsonResponse({ path: objectPath, signedUrl: data.signedUrl, token: data.token }, 200, req);
  } catch (err) {
    return handleEdgeError(err, req);
  }
});
