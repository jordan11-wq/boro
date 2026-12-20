/**
 * Utilitaires monétaires FCFA (XOF) : toujours des entiers, jamais de décimales.
 */
export function assertFcfaInteger(amount: number, label = 'Montant FCFA'): void {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`${label} invalide : doit être un entier FCFA sans décimales (${amount})`);
  }
}

export interface FormatFcfaOptions {
  withCurrency?: boolean;
  showSign?: boolean;
}

export function formatFcfa(amount: number, options: FormatFcfaOptions = {}): string {
  assertFcfaInteger(amount);

  const { withCurrency = true, showSign = false } = options;
  const sign = amount < 0 ? '-' : showSign && amount > 0 ? '+' : '';
  const absDigits = Math.abs(amount).toString();
  const grouped = absDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return withCurrency ? `${sign}${grouped} FCFA` : `${sign}${grouped}`;
}
