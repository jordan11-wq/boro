/**
 * Valide qu'une URL de redirection (?next=...) reste strictement interne à l'application.
 * Bloque les Open Redirects (https://..., //evil.com, javascript:..., retours chariot).
 */
export function sanitizeInternalRedirect(
  raw: string | null | undefined,
  fallback = '/accueil',
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\r\n]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}
