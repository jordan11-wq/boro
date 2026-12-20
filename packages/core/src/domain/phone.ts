/**
 * Normalisation et formatage des numéros de téléphone ivoiriens (+225 + 10 chiffres).
 */
export const CI_COUNTRY_CODE = '+225';

const CI_LOCAL_10_DIGITS_REGEX = /^(01|05|07|21|25|27)\d{8}$/;

export class InvalidPhoneError extends Error {
  readonly input: string;

  constructor(input: string, reason = 'Numéro ivoirien invalide (10 chiffres attendus après +225)') {
    super(reason);
    this.name = 'InvalidPhoneError';
    this.input = input;
  }
}

/**
 * Normalise un numéro de téléphone de Côte d'Ivoire au format E.164 `+225XXXXXXXXXX`.
 * Accepte : `+2250701020304`, `00225 07 01 02 03 04`, `2250701020304`, `07 01 02 03 04`.
 */
export function normalizeCiPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new InvalidPhoneError(raw, 'Le numéro de téléphone est obligatoire');
  }

  const cleaned = trimmed.replace(/[\s\-().]/g, '');
  let localDigits: string;

  if (cleaned.startsWith('+225')) {
    localDigits = cleaned.slice(4);
  } else if (cleaned.startsWith('00225')) {
    localDigits = cleaned.slice(5);
  } else if (cleaned.startsWith('225') && cleaned.length === 13) {
    localDigits = cleaned.slice(3);
  } else if (/^\d{10}$/.test(cleaned)) {
    localDigits = cleaned;
  } else {
    throw new InvalidPhoneError(raw);
  }

  if (!CI_LOCAL_10_DIGITS_REGEX.test(localDigits)) {
    throw new InvalidPhoneError(raw);
  }

  return `${CI_COUNTRY_CODE}${localDigits}`;
}

export function isValidCiPhone(raw: string): boolean {
  try {
    normalizeCiPhone(raw);
    return true;
  } catch {
    return false;
  }
}

/**
 * Formate un numéro normalisé ou brut pour l'affichage : `+225 07 01 02 03 04`.
 */
export function formatCiPhone(raw: string): string {
  const normalized = normalizeCiPhone(raw);
  const local = normalized.slice(4);
  const pairs = local.match(/\d{2}/g);
  return pairs ? `${CI_COUNTRY_CODE} ${pairs.join(' ')}` : normalized;
}
