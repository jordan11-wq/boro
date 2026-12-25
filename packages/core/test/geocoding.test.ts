import { describe, expect, it } from 'vitest';

import {
  ABIDJAN_LANDMARKS,
  GRAND_ABIDJAN_COMMUNES,
  detectAbidjanCommune,
  searchLocalAbidjanPlaces,
} from '../src/domain/geocoding';

describe('Grand Abidjan free geocoding & landmark lookup', () => {
  it('detects the closest Grand Abidjan commune from GPS coordinates', () => {
    expect(detectAbidjanCommune({ lat: 5.3468, lng: -4.0695 })).toBe('Yopougon');
    expect(detectAbidjanCommune({ lat: 5.3267, lng: -4.0205 })).toBe('Plateau');
    expect(detectAbidjanCommune({ lat: 5.2614, lng: -3.9263 })).toBe('Port-Bouët');
    expect(detectAbidjanCommune({ lat: 5.4161, lng: -4.0159 })).toBe('Abobo');
    expect(detectAbidjanCommune({ lat: 5.3605, lng: -3.9871 })).toBe('Cocody');
    expect(detectAbidjanCommune({ lat: 5.4488, lng: -4.0635 })).toBe("N'Dotré");
    expect(detectAbidjanCommune({ lat: 5.4946, lng: -4.0518 })).toBe('Anyama');
    expect(detectAbidjanCommune({ lat: 5.2118, lng: -3.7388 })).toBe('Grand-Bassam');
    expect(detectAbidjanCommune({ lat: 5.3189, lng: -4.2535 })).toBe('Songon');
    expect(detectAbidjanCommune({ lat: 5.3324, lng: -4.0419 })).toBe('Attécoubé');
  });

  it('includes all Grand Abidjan communes and finds landmarks accent/apostrophe-insensitively', () => {
    for (const expected of [
      "N'Dotré",
      'Anyama',
      'Grand-Bassam',
      'Songon',
      'Attécoubé',
      'Brofodoumé',
      'Dabou',
      'Bonoua',
      'Jacqueville',
      'Azaguié',
      'Alépé',
      'Bingerville',
    ]) {
      expect(GRAND_ABIDJAN_COMMUNES).toContain(expected);
    }

    const siporex = searchLocalAbidjanPlaces('siporex');
    expect(siporex.length).toBeGreaterThanOrEqual(1);
    expect(siporex[0]?.commune).toBe('Yopougon');

    const ndotre = searchLocalAbidjanPlaces('ndotre');
    expect(ndotre.length).toBeGreaterThanOrEqual(1);
    expect(ndotre[0]?.commune).toBe("N'Dotré");

    const anyama = searchLocalAbidjanPlaces('anyama');
    expect(anyama.length).toBeGreaterThanOrEqual(1);
    expect(anyama[0]?.commune).toBe('Anyama');

    const bassam = searchLocalAbidjanPlaces('grand bassam');
    expect(bassam.length).toBeGreaterThanOrEqual(1);
    expect(bassam[0]?.commune).toBe('Grand-Bassam');

    const songon = searchLocalAbidjanPlaces('songon');
    expect(songon.length).toBeGreaterThanOrEqual(1);
    expect(songon[0]?.commune).toBe('Songon');

    const adjame = searchLocalAbidjanPlaces('adjame liberte');
    expect(adjame.length).toBeGreaterThanOrEqual(1);
    expect(adjame[0]?.commune).toBe('Adjamé');

    const aeroport = searchLocalAbidjanPlaces('aeroport');
    expect(aeroport.length).toBeGreaterThanOrEqual(1);
    expect(aeroport[0]?.commune).toBe('Port-Bouët');
    expect(ABIDJAN_LANDMARKS.length).toBeGreaterThanOrEqual(45);
  });
});
