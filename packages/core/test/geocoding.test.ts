import { describe, expect, it } from 'vitest';

import {
  ABIDJAN_LANDMARKS,
  detectAbidjanCommune,
  searchLocalAbidjanPlaces,
} from '../src/domain/geocoding';

describe('Abidjan free geocoding & landmark lookup', () => {
  it('detects the closest Abidjan commune from GPS coordinates', () => {
    expect(detectAbidjanCommune({ lat: 5.3468, lng: -4.0695 })).toBe('Yopougon');
    expect(detectAbidjanCommune({ lat: 5.3267, lng: -4.0205 })).toBe('Plateau');
    expect(detectAbidjanCommune({ lat: 5.2614, lng: -3.9263 })).toBe('Port-Bouët');
    expect(detectAbidjanCommune({ lat: 5.4161, lng: -4.0159 })).toBe('Abobo');
    expect(detectAbidjanCommune({ lat: 5.3605, lng: -3.9871 })).toBe('Cocody');
  });

  it('finds landmarks accent-insensitively across communes', () => {
    const siporex = searchLocalAbidjanPlaces('siporex');
    expect(siporex.length).toBeGreaterThanOrEqual(1);
    expect(siporex[0]?.commune).toBe('Yopougon');

    const adjame = searchLocalAbidjanPlaces('adjame liberte');
    expect(adjame.length).toBeGreaterThanOrEqual(1);
    expect(adjame[0]?.commune).toBe('Adjamé');

    const aeroport = searchLocalAbidjanPlaces('aeroport');
    expect(aeroport.length).toBeGreaterThanOrEqual(1);
    expect(aeroport[0]?.commune).toBe('Port-Bouët');
    expect(ABIDJAN_LANDMARKS.length).toBeGreaterThanOrEqual(20);
  });
});
