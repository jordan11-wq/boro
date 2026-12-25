import type { GeoPoint } from '../data/types';

export interface AbidjanPlaceSuggestion {
  id: string;
  label: string;
  commune: string;
  subtitle: string;
  point: GeoPoint;
  source: 'local' | 'photon';
}

/**
 * Toutes les communes du District Autonome d'Abidjan et du Grand Abidjan
 * (13 communes du District + pôles périphériques livrés chaque jour).
 */
export const ABIDJAN_COMMUNE_CENTERS: ReadonlyArray<{
  commune: string;
  point: GeoPoint;
}> = [
  { commune: 'Abobo', point: { lat: 5.4161, lng: -4.0159 } },
  { commune: 'Adjamé', point: { lat: 5.3514, lng: -4.0235 } },
  { commune: 'Alépé', point: { lat: 5.4956, lng: -3.6639 } },
  { commune: 'Anyama', point: { lat: 5.4946, lng: -4.0518 } },
  { commune: 'Attécoubé', point: { lat: 5.3324, lng: -4.0419 } },
  { commune: 'Azaguié', point: { lat: 5.6295, lng: -4.0861 } },
  { commune: 'Bingerville', point: { lat: 5.3558, lng: -3.8944 } },
  { commune: 'Bonoua', point: { lat: 5.2725, lng: -3.5963 } },
  { commune: 'Brofodoumé', point: { lat: 5.5128, lng: -3.9306 } },
  { commune: 'Cocody', point: { lat: 5.3605, lng: -3.9871 } },
  { commune: 'Dabou', point: { lat: 5.3256, lng: -4.3768 } },
  { commune: 'Grand-Bassam', point: { lat: 5.2118, lng: -3.7388 } },
  { commune: 'Jacqueville', point: { lat: 5.2054, lng: -4.4146 } },
  { commune: 'Koumassi', point: { lat: 5.2932, lng: -3.9564 } },
  { commune: 'Marcory', point: { lat: 5.3018, lng: -3.9962 } },
  { commune: "N'Dotré", point: { lat: 5.4488, lng: -4.0635 } },
  { commune: 'Plateau', point: { lat: 5.3267, lng: -4.0205 } },
  { commune: 'Port-Bouët', point: { lat: 5.2544, lng: -3.8922 } },
  { commune: 'Songon', point: { lat: 5.3189, lng: -4.2535 } },
  { commune: 'Treichville', point: { lat: 5.2981, lng: -4.0067 } },
  { commune: 'Yopougon', point: { lat: 5.3371, lng: -4.0752 } },
];

export const GRAND_ABIDJAN_COMMUNES: readonly string[] = ABIDJAN_COMMUNE_CENTERS.map(
  (entry) => entry.commune,
);

export const ABIDJAN_LANDMARKS: readonly AbidjanPlaceSuggestion[] = [
  // Yopougon
  {
    id: 'loc-yop-siporex',
    label: 'Carrefour Siporex',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Pharmacie Siporex & Gare',
    point: { lat: 5.3468, lng: -4.0695 },
    source: 'local',
  },
  {
    id: 'loc-yop-niangon',
    label: 'Niangon Nord — Carrefour Sapeurs-Pompiers',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Niangon Nord',
    point: { lat: 5.3371, lng: -4.0752 },
    source: 'local',
  },
  {
    id: 'loc-yop-maroc',
    label: 'Yopougon Maroc — Carrefour Anador',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Quartier Maroc',
    point: { lat: 5.3435, lng: -4.0884 },
    source: 'local',
  },
  {
    id: 'loc-yop-palais',
    label: 'Palais de Justice de Yopougon',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Selmer / Sideci',
    point: { lat: 5.3412, lng: -4.0615 },
    source: 'local',
  },
  {
    id: 'loc-yop-cosmos',
    label: 'Centre Commercial Cosmos Yopougon',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Sicogi / Rue Princesse',
    point: { lat: 5.3408, lng: -4.0736 },
    source: 'local',
  },
  {
    id: 'loc-yop-gesco',
    label: 'Carrefour Gesco — Yopougon',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Route de Dabou / Autoroute du Nord',
    point: { lat: 5.3679, lng: -4.1112 },
    source: 'local',
  },
  {
    id: 'loc-yop-zi',
    label: 'Zone Industrielle de Yopougon',
    commune: 'Yopougon',
    subtitle: 'Yopougon · Zone Industrielle',
    point: { lat: 5.3698, lng: -4.0826 },
    source: 'local',
  },
  // N'Dotré
  {
    id: 'loc-ndo-carrefour',
    label: "Carrefour N'Dotré — Marché",
    commune: "N'Dotré",
    subtitle: "N'Dotré · Axe Abobo / Yopougon",
    point: { lat: 5.4488, lng: -4.0635 },
    source: 'local',
  },
  {
    id: 'loc-ndo-cite',
    label: "N'Dotré — Cité & Pharmacie N'Dotré",
    commune: "N'Dotré",
    subtitle: "N'Dotré · Nouveau quartier résidentiel",
    point: { lat: 5.4535, lng: -4.0692 },
    source: 'local',
  },
  // Anyama
  {
    id: 'loc-any-centre',
    label: "Mairie & Grand Marché d'Anyama",
    commune: 'Anyama',
    subtitle: 'Anyama · Centre-ville',
    point: { lat: 5.4946, lng: -4.0518 },
    source: 'local',
  },
  {
    id: 'loc-any-ebimpe',
    label: "Stade Olympique Alassane Ouattara — Ébimpé",
    commune: 'Anyama',
    subtitle: 'Anyama · Ébimpé / Carrefour Stade',
    point: { lat: 5.4836, lng: -4.0738 },
    source: 'local',
  },
  // Abobo
  {
    id: 'loc-abo-mairie',
    label: 'Rond-Point Mairie d’Abobo',
    commune: 'Abobo',
    subtitle: 'Abobo · Centre & Gare',
    point: { lat: 5.4161, lng: -4.0159 },
    source: 'local',
  },
  {
    id: 'loc-abo-pk18',
    label: 'Abobo PK18 — Carrefour',
    commune: 'Abobo',
    subtitle: 'Abobo · Route d’Anyama / PK18',
    point: { lat: 5.4418, lng: -4.0352 },
    source: 'local',
  },
  {
    id: 'loc-abo-baoule',
    label: 'Abobo Baoulé — Carrefour',
    commune: 'Abobo',
    subtitle: 'Abobo · Abobo Baoulé',
    point: { lat: 5.4295, lng: -3.9978 },
    source: 'local',
  },
  // Attécoubé
  {
    id: 'loc-att-mairie',
    label: 'Mairie d’Attécoubé — Santé',
    commune: 'Attécoubé',
    subtitle: 'Attécoubé · Centre',
    point: { lat: 5.3324, lng: -4.0419 },
    source: 'local',
  },
  {
    id: 'loc-att-sanctuaire',
    label: 'Sanctuaire Marial — Attécoubé',
    commune: 'Attécoubé',
    subtitle: 'Attécoubé · Cité Fairmont',
    point: { lat: 5.3446, lng: -4.0367 },
    source: 'local',
  },
  {
    id: 'loc-att-locodjro',
    label: 'Locodjro — Abobo-Doumé',
    commune: 'Attécoubé',
    subtitle: 'Attécoubé · Pont & Lagune',
    point: { lat: 5.3204, lng: -4.0496 },
    source: 'local',
  },
  // Adjamé
  {
    id: 'loc-adj-liberte',
    label: 'Rond-Point Adjamé Liberté',
    commune: 'Adjamé',
    subtitle: 'Adjamé · Gare & Marché Liberté',
    point: { lat: 5.3536, lng: -4.0229 },
    source: 'local',
  },
  {
    id: 'loc-adj-forum',
    label: 'Forum des Marchés d’Adjamé',
    commune: 'Adjamé',
    subtitle: 'Adjamé · Boulevard Nangui Abrogoua',
    point: { lat: 5.3489, lng: -4.0258 },
    source: 'local',
  },
  // Cocody
  {
    id: 'loc-coc-angre8',
    label: 'Angré 8e Tranche — Carrefour Gestoci',
    commune: 'Cocody',
    subtitle: 'Cocody · Angré',
    point: { lat: 5.3885, lng: -3.9871 },
    source: 'local',
  },
  {
    id: 'loc-coc-angre-chu',
    label: 'Nouveau CHU d’Angré',
    commune: 'Cocody',
    subtitle: 'Cocody · Angré Fin Goudron',
    point: { lat: 5.4016, lng: -3.9721 },
    source: 'local',
  },
  {
    id: 'loc-coc-riviera2',
    label: 'Riviera 2 — Rond-Point Cap Nord',
    commune: 'Cocody',
    subtitle: 'Cocody · Riviera 2',
    point: { lat: 5.3538, lng: -3.9722 },
    source: 'local',
  },
  {
    id: 'loc-coc-palmeraie',
    label: 'Riviera Palmeraie — Rond-Point',
    commune: 'Cocody',
    subtitle: 'Cocody · Palmeraie',
    point: { lat: 5.3687, lng: -3.9569 },
    source: 'local',
  },
  {
    id: 'loc-coc-faya',
    label: 'Carrefour Faya — Riviera',
    commune: 'Cocody',
    subtitle: 'Cocody · Faya / Route de Bingerville',
    point: { lat: 5.3636, lng: -3.9301 },
    source: 'local',
  },
  {
    id: 'loc-coc-abatta',
    label: 'Abatta — Carrefour Abatta',
    commune: 'Cocody',
    subtitle: 'Cocody · Riviera Abatta / M’Badon',
    point: { lat: 5.3489, lng: -3.9245 },
    source: 'local',
  },
  {
    id: 'loc-coc-vallon',
    label: 'Deux-Plateaux Vallon — Rue des Jardins',
    commune: 'Cocody',
    subtitle: 'Cocody · II Plateaux',
    point: { lat: 5.3604, lng: -3.9972 },
    source: 'local',
  },
  {
    id: 'loc-coc-stjean',
    label: 'Cocody Saint-Jean — Carrefour',
    commune: 'Cocody',
    subtitle: 'Cocody · Boulevard de France',
    point: { lat: 5.3441, lng: -3.9974 },
    source: 'local',
  },
  // Marcory
  {
    id: 'loc-mar-zone4',
    label: 'Marcory Zone 4 — Rue Pierre-et-Marie-Curie',
    commune: 'Marcory',
    subtitle: 'Marcory · Zone 4C',
    point: { lat: 5.2896, lng: -3.9788 },
    source: 'local',
  },
  {
    id: 'loc-mar-prima',
    label: 'Prima Center — Zone 4',
    commune: 'Marcory',
    subtitle: 'Marcory · Boulevard Valéry Giscard d’Estaing',
    point: { lat: 5.2914, lng: -3.9802 },
    source: 'local',
  },
  {
    id: 'loc-mar-cap',
    label: 'Centre Commercial Cap Sud',
    commune: 'Marcory',
    subtitle: 'Marcory · Boulevard VGE',
    point: { lat: 5.2947, lng: -3.9921 },
    source: 'local',
  },
  {
    id: 'loc-mar-lagunes',
    label: 'Pharmacie des Lagunes — Marcory',
    commune: 'Marcory',
    subtitle: 'Marcory · Zone 4',
    point: { lat: 5.3018, lng: -3.9962 },
    source: 'local',
  },
  // Plateau
  {
    id: 'loc-pla-postel',
    label: 'Immeuble Postel 2001',
    commune: 'Plateau',
    subtitle: 'Plateau · Boulevard Angoulvant',
    point: { lat: 5.3267, lng: -4.0205 },
    source: 'local',
  },
  {
    id: 'loc-pla-cite',
    label: 'Cité Administrative du Plateau',
    commune: 'Plateau',
    subtitle: 'Plateau · Centre d’affaires',
    point: { lat: 5.3292, lng: -4.0218 },
    source: 'local',
  },
  // Treichville
  {
    id: 'loc-tre-marche',
    label: 'Grand Marché de Treichville',
    commune: 'Treichville',
    subtitle: 'Treichville · Avenue 16',
    point: { lat: 5.2981, lng: -4.0067 },
    source: 'local',
  },
  {
    id: 'loc-tre-palais',
    label: 'Palais des Sports de Treichville',
    commune: 'Treichville',
    subtitle: 'Treichville · Boulevard VGE',
    point: { lat: 5.3036, lng: -4.0033 },
    source: 'local',
  },
  // Koumassi
  {
    id: 'loc-kou-carrefour',
    label: 'Grand Carrefour de Koumassi',
    commune: 'Koumassi',
    subtitle: 'Koumassi · Boulevard du Gabon',
    point: { lat: 5.2932, lng: -3.9564 },
    source: 'local',
  },
  {
    id: 'loc-kou-remblais',
    label: 'Koumassi Remblais — Pharmacie',
    commune: 'Koumassi',
    subtitle: 'Koumassi · Remblais',
    point: { lat: 5.2965, lng: -3.9472 },
    source: 'local',
  },
  // Port-Bouët
  {
    id: 'loc-pb-aeroport',
    label: 'Aéroport Félix Houphouët-Boigny',
    commune: 'Port-Bouët',
    subtitle: 'Port-Bouët · Zone aéroportuaire',
    point: { lat: 5.2614, lng: -3.9263 },
    source: 'local',
  },
  {
    id: 'loc-pb-vridi',
    label: 'Port-Bouët Vridi — Zone Industrielle',
    commune: 'Port-Bouët',
    subtitle: 'Port-Bouët · Vridi Cité & Port',
    point: { lat: 5.2584, lng: -3.9985 },
    source: 'local',
  },
  {
    id: 'loc-pb-gonzague',
    label: 'Gonzagueville — Carrefour',
    commune: 'Port-Bouët',
    subtitle: 'Port-Bouët · Route de Bassam',
    point: { lat: 5.2491, lng: -3.8695 },
    source: 'local',
  },
  // Bingerville
  {
    id: 'loc-bin-carrefour',
    label: 'Carrefour Bingerville — Marché',
    commune: 'Bingerville',
    subtitle: 'Bingerville · Centre',
    point: { lat: 5.3558, lng: -3.8944 },
    source: 'local',
  },
  {
    id: 'loc-bin-jardin',
    label: 'Jardin Botanique & Hôpital de Bingerville',
    commune: 'Bingerville',
    subtitle: 'Bingerville · Centre-ville',
    point: { lat: 5.3592, lng: -3.8891 },
    source: 'local',
  },
  // Grand-Bassam
  {
    id: 'loc-bas-centre',
    label: 'Grand-Bassam — Carrefour & Mairie',
    commune: 'Grand-Bassam',
    subtitle: 'Grand-Bassam · Centre-ville',
    point: { lat: 5.2118, lng: -3.7388 },
    source: 'local',
  },
  {
    id: 'loc-bas-france',
    label: 'Grand-Bassam — Quartier France & Plage',
    commune: 'Grand-Bassam',
    subtitle: 'Grand-Bassam · Quartier France',
    point: { lat: 5.1959, lng: -3.7351 },
    source: 'local',
  },
  {
    id: 'loc-bas-modeste',
    label: 'Modeste — Carrefour Route de Bassam',
    commune: 'Grand-Bassam',
    subtitle: 'Grand-Bassam · Modeste / Vitib',
    point: { lat: 5.2286, lng: -3.7945 },
    source: 'local',
  },
  // Songon
  {
    id: 'loc-son-kassemble',
    label: 'Songon Kassemblé — Carrefour',
    commune: 'Songon',
    subtitle: 'Songon · Route de Dabou',
    point: { lat: 5.3189, lng: -4.2535 },
    source: 'local',
  },
  {
    id: 'loc-son-agban',
    label: 'Songon Agban — Carrefour & Mairie',
    commune: 'Songon',
    subtitle: 'Songon · Agban / Km 17',
    point: { lat: 5.3292, lng: -4.2225 },
    source: 'local',
  },
  // Brofodoumé
  {
    id: 'loc-bro-centre',
    label: 'Brofodoumé — Centre & Sous-préfecture',
    commune: 'Brofodoumé',
    subtitle: 'Brofodoumé · District d’Abidjan',
    point: { lat: 5.5128, lng: -3.9306 },
    source: 'local',
  },
  // Dabou
  {
    id: 'loc-dab-centre',
    label: 'Dabou — Grand Marché & Carrefour',
    commune: 'Dabou',
    subtitle: 'Dabou · Grand Abidjan Ouest',
    point: { lat: 5.3256, lng: -4.3768 },
    source: 'local',
  },
  // Bonoua
  {
    id: 'loc-bon-centre',
    label: 'Bonoua — Grand Carrefour & Gare',
    commune: 'Bonoua',
    subtitle: 'Bonoua · Grand Abidjan Est',
    point: { lat: 5.2725, lng: -3.5963 },
    source: 'local',
  },
  // Jacqueville
  {
    id: 'loc-jac-centre',
    label: 'Jacqueville — Centre-ville & Pont',
    commune: 'Jacqueville',
    subtitle: 'Jacqueville · Grand Abidjan Sud-Ouest',
    point: { lat: 5.2054, lng: -4.4146 },
    source: 'local',
  },
  // Azaguié
  {
    id: 'loc-aza-centre',
    label: 'Azaguié — Gare & Centre-ville',
    commune: 'Azaguié',
    subtitle: 'Azaguié · Grand Abidjan Nord',
    point: { lat: 5.6295, lng: -4.0861 },
    source: 'local',
  },
  // Alépé
  {
    id: 'loc-ale-centre',
    label: 'Alépé — Centre & Mairie',
    commune: 'Alépé',
    subtitle: 'Alépé · Grand Abidjan Nord-Est',
    point: { lat: 5.4956, lng: -3.6639 },
    source: 'local',
  },
];

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

function squaredDist(a: GeoPoint, b: GeoPoint): number {
  const dLat = a.lat - b.lat;
  const dLng = a.lng - b.lng;
  return dLat * dLat + dLng * dLng;
}

/**
 * Détecte automatiquement la commune du Grand Abidjan la plus proche d'un point GPS.
 */
export function detectAbidjanCommune(point: GeoPoint): string {
  let bestCommune = 'Marcory';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const entry of ABIDJAN_COMMUNE_CENTERS) {
    const d = squaredDist(point, entry.point);
    if (d < bestDist) {
      bestDist = d;
      bestCommune = entry.commune;
    }
  }
  return bestCommune;
}

/**
 * Recherche instantanée hors ligne dans les repères du Grand Abidjan (0 ms).
 */
export function searchLocalAbidjanPlaces(query: string, limit = 8): AbidjanPlaceSuggestion[] {
  const clean = normalizeSearchText(query);
  if (!clean) return ABIDJAN_LANDMARKS.slice(0, limit);

  const tokens = clean.split(/\s+/).filter(Boolean);
  return ABIDJAN_LANDMARKS.filter((item) => {
    const haystack = normalizeSearchText(`${item.label} ${item.commune} ${item.subtitle}`);
    const compactHaystack = haystack.replace(/\s+/g, '');
    return tokens.every((t) => haystack.includes(t) || compactHaystack.includes(t));
  }).slice(0, limit);
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    suburb?: string;
  };
}

/**
 * Recherche combinée gratuite : repères locaux instantanés + OpenStreetMap Photon (Grand Abidjan).
 * Aucune clé API ni carte bancaire requise ; repli transparent hors ligne.
 */
export async function searchAbidjanPlaces(
  query: string,
  options?: { signal?: AbortSignal; limit?: number },
): Promise<AbidjanPlaceSuggestion[]> {
  const limit = options?.limit ?? 8;
  const localMatches = searchLocalAbidjanPlaces(query, limit);
  const trimmed = query.trim();

  if (trimmed.length < 2 || typeof fetch === 'undefined') {
    return localMatches;
  }

  try {
    const url = new URL('https://photon.komoot.io/api/');
    url.searchParams.set('q', `${trimmed} Côte d'Ivoire`);
    url.searchParams.set('lat', '5.3364');
    url.searchParams.set('lon', '-4.0267');
    // Bbox élargie couvrant tout le Grand Abidjan : Jacqueville/Dabou à Bonoua/Alépé, Grand-Bassam à Azaguié
    url.searchParams.set('bbox', '-4.55,5.10,-3.50,5.72');
    url.searchParams.set('limit', String(limit));

    const res = await fetch(url.toString(), {
      signal: options?.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return localMatches;

    const json = (await res.json()) as { features?: PhotonFeature[] };
    const remoteMatches: AbidjanPlaceSuggestion[] = [];
    const seen = new Set(localMatches.map((m) => normalizeSearchText(m.label)));

    for (const feature of json.features ?? []) {
      const coords = feature.geometry?.coordinates;
      const props = feature.properties;
      if (!coords || coords.length < 2 || !props) continue;

      const point: GeoPoint = {
        lat: Number(coords[1].toFixed(6)),
        lng: Number(coords[0].toFixed(6)),
      };
      const label = (props.name || props.street || props.district || props.suburb || '').trim();
      if (!label) continue;

      const key = normalizeSearchText(label);
      if (seen.has(key)) continue;
      seen.add(key);

      const commune = detectAbidjanCommune(point);
      const subtitleParts = [commune, props.district || props.suburb || props.street]
        .filter((part): part is string => Boolean(part && part.trim() && part !== label));

      remoteMatches.push({
        id: `photon-${props.osm_id ?? remoteMatches.length}-${point.lat}`,
        label,
        commune,
        subtitle: subtitleParts.join(' · ') || `${commune} · Grand Abidjan`,
        point,
        source: 'photon',
      });
    }

    return [...localMatches, ...remoteMatches].slice(0, limit);
  } catch {
    return localMatches;
  }
}

/**
 * Géocodage inversé gratuit : trouve la commune + le repère le plus proche d'une coordonnée GPS.
 */
export async function reverseGeocodeAbidjan(
  point: GeoPoint,
  signal?: AbortSignal,
): Promise<{ commune: string; landmark: string }> {
  const commune = detectAbidjanCommune(point);
  const fallbackLandmark = `Position GPS (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`;

  if (typeof fetch === 'undefined') {
    return { commune, landmark: fallbackLandmark };
  }

  try {
    const url = new URL('https://photon.komoot.io/reverse');
    url.searchParams.set('lat', String(point.lat));
    url.searchParams.set('lon', String(point.lng));

    const res = await fetch(url.toString(), {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { commune, landmark: fallbackLandmark };

    const json = (await res.json()) as { features?: PhotonFeature[] };
    const props = json.features?.[0]?.properties;
    const parts = [props?.name, props?.street, props?.district || props?.suburb]
      .filter((p): p is string => Boolean(p && p.trim()));

    if (parts.length === 0) {
      return { commune, landmark: fallbackLandmark };
    }
    return {
      commune,
      landmark: Array.from(new Set(parts)).slice(0, 2).join(', '),
    };
  } catch {
    return { commune, landmark: fallbackLandmark };
  }
}
