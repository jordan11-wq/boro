import { describe, expect, it } from 'vitest';

import { InvalidPhoneError, formatCiPhone, isValidCiPhone, normalizeCiPhone } from '../src';

describe('Côte d’Ivoire phone normalization (+225)', () => {
  it('normalizes valid +225, 00225, 225 and local 10-digit formats', () => {
    expect(normalizeCiPhone('+2250701020304')).toBe('+2250701020304');
    expect(normalizeCiPhone('+225 07 01 02 03 04')).toBe('+2250701020304');
    expect(normalizeCiPhone('00225 05-44-55-66-77')).toBe('+2250544556677');
    expect(normalizeCiPhone('2250102030405')).toBe('+2250102030405');
    expect(normalizeCiPhone('07 08 09 10 11')).toBe('+2250708091011');
    expect(normalizeCiPhone('27 22 44 55 66')).toBe('+2252722445566');
  });

  it('formats normalized phones in readable French pairs', () => {
    expect(formatCiPhone('0701020304')).toBe('+225 07 01 02 03 04');
    expect(formatCiPhone('+2250506070809')).toBe('+225 05 06 07 08 09');
  });

  it('rejects old 8-digit numbers, foreign prefixes and garbage input', () => {
    const invalidNumbers = [
      '',
      '   ',
      '07010203',
      '+22507010203',
      '+33612345678',
      '0901020304',
      'bonjour',
      '+22507010203045',
    ];

    for (const raw of invalidNumbers) {
      expect(isValidCiPhone(raw)).toBe(false);
      expect(() => normalizeCiPhone(raw)).toThrow(InvalidPhoneError);
    }
  });
});
