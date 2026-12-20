import { describe, expect, it } from 'vitest';

import { assertFcfaInteger, formatFcfa } from '../src';

describe('FCFA money helpers', () => {
  it('formats integer FCFA amounts with French thousand spaces and no decimals', () => {
    expect(formatFcfa(0)).toBe('0 FCFA');
    expect(formatFcfa(500)).toBe('500 FCFA');
    expect(formatFcfa(2050)).toBe('2 050 FCFA');
    expect(formatFcfa(1500000)).toBe('1 500 000 FCFA');
    expect(formatFcfa(-369)).toBe('-369 FCFA');
    expect(formatFcfa(1681, { showSign: true })).toBe('+1 681 FCFA');
    expect(formatFcfa(2050, { withCurrency: false })).toBe('2 050');
  });

  it('rejects decimals, NaN and Infinity', () => {
    expect(() => assertFcfaInteger(2050.5)).toThrow(RangeError);
    expect(() => formatFcfa(12.34)).toThrow(RangeError);
    expect(() => formatFcfa(Number.NaN)).toThrow(RangeError);
    expect(() => formatFcfa(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
