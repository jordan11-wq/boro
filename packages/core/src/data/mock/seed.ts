import { computeOrderPrice } from '../../domain/pricing';
import type { OrderStatus } from '../../domain/status';
import type {
  AdminNotificationRecord,
  DriverRecord,
  GeoPoint,
  OrderMessageRecord,
  OrderRecord,
  ProfileRecord,
  ReportRecord,
  SavedAddressRecord,
  WalletMovementRecord,
} from '../types';

export interface MockDatabaseState {
  profiles: ProfileRecord[];
  drivers: DriverRecord[];
  orders: OrderRecord[];
  orderMessages: Record<string, OrderMessageRecord[]>;
  excludedDriverIdsByOrder: Record<string, string[]>;
  savedAddresses: SavedAddressRecord[];
  walletMovements: WalletMovementRecord[];
  reports: ReportRecord[];
  adminNotifications?: AdminNotificationRecord[];
  refusedOfferOrderIds: Record<string, string[]>;
  sessions: {
    client: string | null;
    livreur: string | null;
    admin: string | null;
  };
}

const COMMUNE_POINTS: Record<string, GeoPoint> = {
  Marcory: { lat: 5.3018, lng: -3.9962 },
  Cocody: { lat: 5.3605, lng: -3.9871 },
  Plateau: { lat: 5.3267, lng: -4.0205 },
  Treichville: { lat: 5.2981, lng: -4.0067 },
  Koumassi: { lat: 5.2932, lng: -3.9564 },
  'Port-Bouët': { lat: 5.2544, lng: -3.8922 },
  Yopougon: { lat: 5.3468, lng: -4.0695 },
  Adjamé: { lat: 5.3514, lng: -4.0235 },
  Abobo: { lat: 5.4161, lng: -4.0159 },
  Bingerville: { lat: 5.3558, lng: -3.8944 },
};

function pointForCommune(commune: string, offsetIdx = 0): GeoPoint {
  const base = COMMUNE_POINTS[commune] ?? { lat: 5.3364, lng: -4.0267 };
  const jitter = ((offsetIdx % 5) - 2) * 0.0022;
  return {
    lat: Number((base.lat + jitter).toFixed(5)),
    lng: Number((base.lng - jitter * 0.8).toFixed(5)),
  };
}

export const ALL_DRIVER_DOCS = [
  'Selfie en direct (caméra)',
  'CNI Recto',
  'CNI Verso',
  'Permis de conduire',
  'Photo véhicule + plaque',
  'Carte grise',
  "Attestation d'assurance",
] as const;

const DAY_REF = new Date('2026-12-11T14:00:00Z');

export function createInitialMockDatabase(): MockDatabaseState {
  const profiles: ProfileRecord[] = [
    {
      id: 'CLI-101',
      phone: '+2250708452190',
      fullName: 'Aminata Touré',
      role: 'client',
      staffPermission: null,
      accountType: 'professionnel',
      shopName: 'Atelier Amina Mode',
      commune: 'Marcory',
      ratingAvg: 4.9,
      createdAt: '2026-10-02T09:00:00Z',
    },
    {
      id: 'CLI-102',
      phone: '+2250532109844',
      fullName: 'Jean-Luc Aka',
      role: 'client',
      staffPermission: null,
      accountType: 'particulier',
      commune: 'Plateau',
      ratingAvg: 4.8,
      createdAt: '2026-10-14T11:30:00Z',
    },
    {
      id: 'CLI-103',
      phone: '+2250788210419',
      fullName: 'Fatoumata Diallo',
      role: 'client',
      staffPermission: null,
      accountType: 'professionnel',
      shopName: 'Cosmétiques Fati',
      commune: 'Cocody',
      ratingAvg: 4.9,
      createdAt: '2026-10-21T15:10:00Z',
    },
    {
      id: 'CLI-104',
      phone: '+2250141998230',
      fullName: 'Mariam Coulibaly',
      role: 'client',
      staffPermission: null,
      accountType: 'professionnel',
      shopName: 'Boutique Élégance CI',
      commune: 'Adjamé',
      ratingAvg: 4.7,
      createdAt: '2026-11-01T08:45:00Z',
    },
    {
      id: 'CLI-105',
      phone: '+2250765123498',
      fullName: 'Awa Bamba',
      role: 'client',
      staffPermission: null,
      accountType: 'particulier',
      commune: 'Koumassi',
      ratingAvg: 4.8,
      createdAt: '2026-11-12T13:20:00Z',
    },
    {
      id: 'DRV-001',
      phone: '+2250779341208',
      fullName: 'Kouassi Konan',
      role: 'livreur',
      staffPermission: null,
      accountType: 'particulier',
      commune: 'Marcory',
      ratingAvg: 4.9,
      createdAt: '2026-09-18T08:00:00Z',
    },
    {
      id: 'ADM-001',
      phone: '+2250700112233',
      fullName: "Koffi N'Guessan",
      role: 'admin',
      staffPermission: 'super_admin',
      accountType: 'particulier',
      commune: 'Plateau',
      ratingAvg: 5,
      createdAt: '2026-09-01T08:00:00Z',
    },
  ];

  const drivers: DriverRecord[] = [
    {
      id: 'DRV-001',
      fullName: 'Kouassi Konan',
      phone: '+2250779341208',
      status: 'valide',
      vehicleType: 'moto',
      vehicleBrand: 'Yamaha Crux',
      plate: '4821 CI 01',
      commune: 'Marcory',
      momoNumber: '+2250779341208',
      momoOperator: 'Wave',
      emergencyName: 'Konan Ahou',
      emergencyPhone: '+2250511223344',
      isOnline: true,
      location: { lat: 5.3018, lng: -3.9962 },
      ratingAvg: 4.9,
      acceptanceRate: 96,
      deliveriesCount: 48,
      walletBalanceFcfa: 34200,
      codDebtFcfa: 25000,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-09-18T08:00:00Z',
    },
    {
      id: 'DRV-002',
      fullName: 'Bakayoko Ibrahim',
      phone: '+2250566231140',
      status: 'valide',
      vehicleType: 'moto',
      vehicleBrand: 'TVS Apache 125',
      plate: '1902 CI 01',
      commune: 'Treichville',
      momoNumber: '+2250566231140',
      momoOperator: 'Orange Money',
      emergencyName: 'Bakayoko Issa',
      emergencyPhone: '+2250766231199',
      isOnline: true,
      location: { lat: 5.2981, lng: -4.0067 },
      ratingAvg: 4.8,
      acceptanceRate: 94,
      deliveriesCount: 36,
      walletBalanceFcfa: 21800,
      codDebtFcfa: 12000,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-09-24T09:15:00Z',
    },
    {
      id: 'DRV-003',
      fullName: 'Diallo Moussa',
      phone: '+2250142889012',
      status: 'en_attente',
      vehicleType: 'moto',
      vehicleBrand: 'Haojue 125',
      plate: '7741 CI 01',
      commune: 'Koumassi',
      momoNumber: '+2250142889012',
      momoOperator: 'Wave',
      emergencyName: 'Diallo Mariam',
      emergencyPhone: '+2250742889000',
      isOnline: false,
      location: { lat: 5.2942, lng: -3.9531 },
      ratingAvg: 5,
      acceptanceRate: 100,
      deliveriesCount: 0,
      walletBalanceFcfa: 0,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-12-10T14:20:00Z',
    },
    {
      id: 'DRV-004',
      fullName: 'Traoré Souleymane',
      phone: '+2250712558765',
      status: 'suspendu',
      vehicleType: 'moto',
      vehicleBrand: 'Bajaj Boxer',
      plate: '3329 CI 01',
      commune: 'Port-Bouët',
      momoNumber: '+2250712558765',
      momoOperator: 'MTN MoMo',
      emergencyName: 'Traoré Fanta',
      emergencyPhone: '+2250512558700',
      isOnline: false,
      location: { lat: 5.2584, lng: -3.9288 },
      ratingAvg: 4.1,
      acceptanceRate: 78,
      deliveriesCount: 22,
      walletBalanceFcfa: 4200,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 10000,
      documents: ALL_DRIVER_DOCS,
      rejectionReason: 'Assurance moto expirée — renouvellement demandé',
      createdAt: '2026-10-05T10:00:00Z',
    },
    {
      id: 'DRV-005',
      fullName: 'Bamba Seydou',
      phone: '+2250745890123',
      status: 'valide',
      vehicleType: 'moto',
      vehicleBrand: 'Yamaha YBR 125',
      plate: '6120 CI 01',
      commune: 'Cocody',
      momoNumber: '+2250745890123',
      momoOperator: 'Wave',
      emergencyName: 'Bamba Salif',
      emergencyPhone: '+2250545890111',
      isOnline: true,
      location: { lat: 5.3602, lng: -3.9781 },
      ratingAvg: 4.9,
      acceptanceRate: 97,
      deliveriesCount: 64,
      walletBalanceFcfa: 28900,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 20000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-09-10T08:00:00Z',
    },
    {
      id: 'DRV-006',
      fullName: 'Yao Aristide',
      phone: '+2250578912345',
      status: 'valide',
      vehicleType: 'moto',
      vehicleBrand: 'Honda Ace 125',
      plate: '9045 CI 01',
      commune: 'Plateau',
      momoNumber: '+2250578912345',
      momoOperator: 'Orange Money',
      emergencyName: 'Yao Clarisse',
      emergencyPhone: '+2250778912300',
      isOnline: true,
      location: { lat: 5.3267, lng: -4.0205 },
      ratingAvg: 4.8,
      acceptanceRate: 92,
      deliveriesCount: 41,
      walletBalanceFcfa: 16500,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-09-29T08:00:00Z',
    },
    {
      id: 'DRV-007',
      fullName: 'Coulibaly Adama',
      phone: '+2250799412087',
      status: 'valide',
      vehicleType: 'moto',
      vehicleBrand: 'TVS Star HLX',
      plate: '5519 CI 01',
      commune: 'Yopougon',
      momoNumber: '+2250799412087',
      momoOperator: 'Wave',
      emergencyName: 'Coulibaly Sita',
      emergencyPhone: '+2250199412000',
      isOnline: true,
      location: { lat: 5.3371, lng: -4.0752 },
      ratingAvg: 4.7,
      acceptanceRate: 91,
      deliveriesCount: 33,
      walletBalanceFcfa: 12400,
      codDebtFcfa: 18500,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-10-12T10:30:00Z',
    },
    {
      id: 'DRV-008',
      fullName: "N'Guessan Fabrice",
      phone: '+2250751904421',
      status: 'en_attente',
      vehicleType: 'moto',
      vehicleBrand: 'Yamaha Crux',
      plate: '8830 CI 01',
      commune: 'Marcory',
      momoNumber: '+2250751904421',
      momoOperator: 'Wave',
      emergencyName: "N'Guessan Paul",
      emergencyPhone: '+2250551904400',
      isOnline: false,
      location: { lat: 5.3055, lng: -3.9891 },
      ratingAvg: 5,
      acceptanceRate: 100,
      deliveriesCount: 0,
      walletBalanceFcfa: 0,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 15000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-12-11T08:15:00Z',
    },
    {
      id: 'DRV-009',
      fullName: 'Sanogo Lassina',
      phone: '+2250155234987',
      status: 'valide',
      vehicleType: 'tricycle',
      vehicleBrand: 'Apsonic Cargo 200',
      plate: '2298 CI 01',
      commune: 'Adjamé',
      momoNumber: '+2250155234987',
      momoOperator: 'Moov Money',
      emergencyName: 'Sanogo Bintou',
      emergencyPhone: '+2250755234900',
      isOnline: false,
      location: { lat: 5.3514, lng: -4.0229 },
      ratingAvg: 4.8,
      acceptanceRate: 93,
      deliveriesCount: 19,
      walletBalanceFcfa: 19200,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 20000,
      documents: ALL_DRIVER_DOCS,
      createdAt: '2026-10-19T09:00:00Z',
    },
    {
      id: 'DRV-010',
      fullName: 'Ouattara Karim',
      phone: '+2250588776655',
      status: 'refuse',
      vehicleType: 'moto',
      vehicleBrand: 'Ktm 125',
      plate: '1104 CI 01',
      commune: 'Abobo',
      momoNumber: '+2250588776655',
      momoOperator: 'Orange Money',
      emergencyName: 'Ouattara Aminata',
      emergencyPhone: '+2250788776600',
      isOnline: false,
      location: { lat: 5.4201, lng: -4.0175 },
      ratingAvg: 5,
      acceptanceRate: 100,
      deliveriesCount: 0,
      walletBalanceFcfa: 0,
      codDebtFcfa: 0,
      codLimitFcfa: 50000,
      depositFcfa: 0,
      documents: ALL_DRIVER_DOCS.slice(0, 5),
      rejectionReason: 'Photo CNI verso illisible et attestation assurance manquante',
      createdAt: '2026-12-08T16:40:00Z',
    },
  ];

  const routes: ReadonlyArray<{
    ref: string;
    clientIdx: number;
    driverIdx: number | null;
    status: OrderStatus;
    pickupCommune: string;
    pickupLandmark: string;
    dropoffCommune: string;
    dropoffLandmark: string;
    distanceMeters: number;
    durationSeconds: number;
    codAmountFcfa: number;
    category: string;
    needsManual?: boolean;
    minutesAgo: number;
  }> = [
    { ref: 'BR-240801', clientIdx: 0, driverIdx: 0, status: 'en_route', pickupCommune: 'Marcory', pickupLandmark: 'Zone 4, face pharmacie des Lagunes', dropoffCommune: 'Cocody', dropoffLandmark: 'Angré 8e Tranche, carrefour Gestoci', distanceMeters: 10000, durationSeconds: 1560, codAmountFcfa: 25000, category: 'Vêtements', minutesAgo: 28 },
    { ref: 'BR-240802', clientIdx: 3, driverIdx: null, status: 'en_attente', pickupCommune: 'Adjamé', pickupLandmark: 'Forum des Marchés, entrée Nord', dropoffCommune: 'Yopougon', dropoffLandmark: 'Niangon Carrefour Sapeurs-Pompiers', distanceMeters: 12000, durationSeconds: 1980, codAmountFcfa: 15000, category: 'Accessoires', needsManual: true, minutesAgo: 7 },
    { ref: 'BR-240803', clientIdx: 2, driverIdx: 4, status: 'en_route', pickupCommune: 'Cocody', pickupLandmark: 'Riviera 3, rond-point', dropoffCommune: 'Marcory', dropoffLandmark: 'Zone 4, rue des Majorettes', distanceMeters: 11500, durationSeconds: 1680, codAmountFcfa: 18500, category: 'Cosmétiques', minutesAgo: 22 },
    { ref: 'BR-240804', clientIdx: 1, driverIdx: 1, status: 'livre', pickupCommune: 'Treichville', pickupLandmark: 'Marché central, avenue 16', dropoffCommune: 'Plateau', dropoffLandmark: 'Immeuble Postel 2001', distanceMeters: 4000, durationSeconds: 840, codAmountFcfa: 0, category: 'Documents', minutesAgo: 55 },
    { ref: 'BR-240805', clientIdx: 2, driverIdx: 5, status: 'en_route', pickupCommune: 'Cocody', pickupLandmark: 'Deux-Plateaux Vallon', dropoffCommune: 'Plateau', dropoffLandmark: 'Avenue Franchet d’Esperey', distanceMeters: 7000, durationSeconds: 1200, codAmountFcfa: 0, category: 'Colis fragile', minutesAgo: 18 },
    { ref: 'BR-240806', clientIdx: 0, driverIdx: null, status: 'en_attente', pickupCommune: 'Marcory', pickupLandmark: 'Zone 4, rue Pierre-et-Marie-Curie', dropoffCommune: 'Cocody', dropoffLandmark: 'Riviera Palmeraie, rue ministre', distanceMeters: 9600, durationSeconds: 1500, codAmountFcfa: 22000, category: 'Vêtements', minutesAgo: 2 },
    { ref: 'BR-240807', clientIdx: 4, driverIdx: null, status: 'en_attente', pickupCommune: 'Koumassi', pickupLandmark: 'Remblais, grand carrefour', dropoffCommune: 'Port-Bouët', dropoffLandmark: 'Gonzagueville, derrière pharmacie Sainte-Anne', distanceMeters: 6200, durationSeconds: 1080, codAmountFcfa: 0, category: 'Colis', minutesAgo: 1 },
    { ref: 'BR-240808', clientIdx: 1, driverIdx: 1, status: 'arrive_ramassage', pickupCommune: 'Plateau', pickupLandmark: 'Tour C, cité administrative', dropoffCommune: 'Marcory', dropoffLandmark: 'Biétry, boulevard de Marseille', distanceMeters: 6800, durationSeconds: 1140, codAmountFcfa: 0, category: 'Documents', minutesAgo: 12 },
    { ref: 'BR-240809', clientIdx: 3, driverIdx: 6, status: 'colis_recupere', pickupCommune: 'Adjamé', pickupLandmark: '220 Logements', dropoffCommune: 'Yopougon', dropoffLandmark: 'Maroc, antenne', distanceMeters: 9400, durationSeconds: 1560, codAmountFcfa: 12000, category: 'Chaussures', minutesAgo: 16 },
    { ref: 'BR-240810', clientIdx: 0, driverIdx: 5, status: 'livreur_trouve', pickupCommune: 'Marcory', pickupLandmark: 'Zone 4, Prima Center', dropoffCommune: 'Treichville', dropoffLandmark: 'Palais des Sports', distanceMeters: 4500, durationSeconds: 900, codAmountFcfa: 0, category: 'Vêtements', minutesAgo: 5 },
    { ref: 'BR-240811', clientIdx: 2, driverIdx: 4, status: 'livre', pickupCommune: 'Cocody', pickupLandmark: 'Angré 7e Tranche', dropoffCommune: 'Cocody', dropoffLandmark: 'Riviera Golf', distanceMeters: 6500, durationSeconds: 1020, codAmountFcfa: 14000, category: 'Cosmétiques', minutesAgo: 95 },
    { ref: 'BR-240812', clientIdx: 0, driverIdx: 0, status: 'livre', pickupCommune: 'Marcory', pickupLandmark: 'Zone 4, pharmacie des Lagunes', dropoffCommune: 'Yopougon', dropoffLandmark: 'Selmer, pharmacie', distanceMeters: 14200, durationSeconds: 2100, codAmountFcfa: 32000, category: 'Vêtements', minutesAgo: 130 },
    { ref: 'BR-240813', clientIdx: 4, driverIdx: 6, status: 'echec', pickupCommune: 'Cocody', pickupLandmark: 'Saint-Jean', dropoffCommune: 'Abobo', dropoffLandmark: 'Rond-point mairie', distanceMeters: 11000, durationSeconds: 1800, codAmountFcfa: 0, category: 'Électronique', minutesAgo: 170 },
    { ref: 'BR-240814', clientIdx: 1, driverIdx: null, status: 'annule', pickupCommune: 'Koumassi', pickupLandmark: 'Prodomo', dropoffCommune: 'Port-Bouët', dropoffLandmark: 'Vridi Cité', distanceMeters: 5800, durationSeconds: 960, codAmountFcfa: 0, category: 'Documents', minutesAgo: 210 },
    { ref: 'BR-240815', clientIdx: 3, driverIdx: 1, status: 'livre', pickupCommune: 'Treichville', pickupLandmark: 'Avenue 12', dropoffCommune: 'Koumassi', dropoffLandmark: 'Sicogi', distanceMeters: 5200, durationSeconds: 900, codAmountFcfa: 9500, category: 'Vêtements', minutesAgo: 240 },
    { ref: 'BR-240816', clientIdx: 2, driverIdx: 4, status: 'livre', pickupCommune: 'Cocody', pickupLandmark: 'Riviera 2', dropoffCommune: 'Plateau', dropoffLandmark: 'Rue du Commerce', distanceMeters: 8400, durationSeconds: 1320, codAmountFcfa: 0, category: 'Cosmétiques', minutesAgo: 310 },
    { ref: 'BR-240817', clientIdx: 0, driverIdx: 0, status: 'livre', pickupCommune: 'Marcory', pickupLandmark: 'Zone 4', dropoffCommune: 'Koumassi', dropoffLandmark: 'Grand Marché', distanceMeters: 4200, durationSeconds: 780, codAmountFcfa: 18500, category: 'Vêtements', minutesAgo: 360 },
    { ref: 'BR-240818', clientIdx: 1, driverIdx: 5, status: 'livre', pickupCommune: 'Plateau', pickupLandmark: 'Immeuble Sciam', dropoffCommune: 'Cocody', dropoffLandmark: 'Ambassades', distanceMeters: 5100, durationSeconds: 900, codAmountFcfa: 0, category: 'Documents', minutesAgo: 420 },
    { ref: 'BR-240819', clientIdx: 4, driverIdx: 6, status: 'livre', pickupCommune: 'Yopougon', pickupLandmark: 'Sideci', dropoffCommune: 'Adjamé', dropoffLandmark: 'Liberté', distanceMeters: 8900, durationSeconds: 1440, codAmountFcfa: 0, category: 'Colis', minutesAgo: 480 },
    { ref: 'BR-240820', clientIdx: 3, driverIdx: 1, status: 'livre', pickupCommune: 'Adjamé', pickupLandmark: 'Gare UTB', dropoffCommune: 'Treichville', dropoffLandmark: 'Gare de Bassam', distanceMeters: 6400, durationSeconds: 1080, codAmountFcfa: 16000, category: 'Accessoires', minutesAgo: 540 },
  ];

  const orders: OrderRecord[] = routes.map((r, idx) => {
    const client = profiles[r.clientIdx]!;
    const driver = r.driverIdx !== null ? drivers[r.driverIdx]! : null;
    const createdAt = new Date(DAY_REF.getTime() - r.minutesAgo * 60_000).toISOString();
    const quote = computeOrderPrice({
      vehicleType: 'moto',
      distanceMeters: r.distanceMeters,
      options: { codAmountFcfa: r.codAmountFcfa },
      at: DAY_REF,
    });

    const events: OrderRecord['events'] = [
      {
        id: `EVT-${idx}-1`,
        status: 'en_attente',
        actorRole: 'client',
        note: `${r.pickupCommune} → ${r.dropoffCommune}`,
        createdAt,
      },
    ];
    if (driver && r.status !== 'en_attente' && r.status !== 'annule') {
      events.push({
        id: `EVT-${idx}-2`,
        status: 'livreur_trouve',
        actorRole: 'livreur',
        note: `${driver.fullName} · ${driver.plate}`,
        createdAt: new Date(DAY_REF.getTime() - Math.max(1, r.minutesAgo - 2) * 60_000).toISOString(),
      });
    }
    if (['arrive_ramassage', 'colis_recupere', 'en_route', 'livre', 'echec'].includes(r.status)) {
      events.push({
        id: `EVT-${idx}-3`,
        status: 'arrive_ramassage',
        actorRole: 'livreur',
        note: r.pickupLandmark,
        createdAt: new Date(DAY_REF.getTime() - Math.max(1, r.minutesAgo - 6) * 60_000).toISOString(),
      });
    }
    if (['colis_recupere', 'en_route', 'livre', 'echec'].includes(r.status)) {
      events.push({
        id: `EVT-${idx}-4`,
        status: 'colis_recupere',
        actorRole: 'livreur',
        note: 'Photo du colis vérifiée',
        hasPhoto: true,
        createdAt: new Date(DAY_REF.getTime() - Math.max(1, r.minutesAgo - 9) * 60_000).toISOString(),
      });
    }
    if (['en_route', 'livre', 'echec'].includes(r.status)) {
      events.push({
        id: `EVT-${idx}-5`,
        status: 'en_route',
        actorRole: 'livreur',
        note: `En direction de ${r.dropoffCommune}`,
        createdAt: new Date(DAY_REF.getTime() - Math.max(1, r.minutesAgo - 11) * 60_000).toISOString(),
      });
    }
    if (r.status === 'livre' || r.status === 'echec' || r.status === 'annule') {
      events.push({
        id: `EVT-${idx}-6`,
        status: r.status,
        actorRole: r.status === 'annule' ? 'client' : 'livreur',
        note:
          r.status === 'livre'
            ? 'Code 4 chiffres validé + photo de remise'
            : r.status === 'echec'
              ? 'Destinataire absent après 12 min d’attente'
              : 'Annulée avant prise en charge',
        hasPhoto: r.status !== 'annule',
        createdAt: new Date(DAY_REF.getTime() - Math.max(0, r.minutesAgo - 22) * 60_000).toISOString(),
      });
    }

    return {
      id: r.ref,
      publicRef: r.ref,
      clientId: client.id,
      clientName: client.fullName,
      driverId: driver?.id ?? null,
      driverName: driver?.fullName ?? null,
      driverPlate: driver?.plate ?? null,
      driverRating: driver?.ratingAvg ?? null,
      vehicleType: 'moto',
      status: r.status,
      distanceMeters: r.distanceMeters,
      durationSeconds: r.durationSeconds,
      priceFcfa: quote.totalFcfa,
      commissionFcfa: quote.commissionFcfa,
      driverEarningFcfa: quote.driverEarningFcfa,
      tipFcfa: 0,
      codAmountFcfa: r.codAmountFcfa,
      codFeeFcfa: quote.codFeeFcfa,
      cancelFeeFcfa: 0,
      paymentMethod: r.codAmountFcfa > 0 ? 'especes' : 'wave',
      payer: 'expediteur',
      category: r.category,
      pickup: {
        seq: 1,
        kind: 'pickup',
        commune: r.pickupCommune,
        landmarkText: r.pickupLandmark,
        contactName: client.fullName,
        contactPhone: client.phone,
        point: pointForCommune(r.pickupCommune, idx),
      },
      dropoff: {
        seq: 2,
        kind: 'dropoff',
        commune: r.dropoffCommune,
        landmarkText: r.dropoffLandmark,
        contactName: 'Yao Serge',
        contactPhone: '+2250544128933',
        point: pointForCommune(r.dropoffCommune, idx + 2),
      },
      events,
      deliveryCode: String(4820 + idx).slice(-4),
      deliveryCodeAttempts: 0,
      trackingToken: `demo-${r.ref}`,
      needsManual: Boolean(r.needsManual),
      clientRating: r.status === 'livre' ? 5 : undefined,
      createdAt,
      acceptedAt: driver ? createdAt : undefined,
      deliveredAt: r.status === 'livre' ? createdAt : undefined,
    };
  });

  const savedAddresses: SavedAddressRecord[] = [
    {
      id: 'ADR-1',
      ownerId: 'CLI-101',
      label: 'Boutique Amina Mode',
      commune: 'Marcory',
      landmarkText: 'Zone 4, face pharmacie des Lagunes',
      contactName: 'Aminata Touré',
      contactPhone: '+2250708452190',
      point: { lat: 5.3018, lng: -3.9962 },
    },
    {
      id: 'ADR-2',
      ownerId: 'CLI-101',
      label: 'Maison',
      commune: 'Cocody',
      landmarkText: 'Riviera Palmeraie, rue ministre, portail blanc',
      contactName: 'Aminata Touré',
      contactPhone: '+2250708452190',
      point: { lat: 5.3672, lng: -3.9524 },
    },
    {
      id: 'ADR-3',
      ownerId: 'CLI-101',
      label: 'Atelier Yao',
      commune: 'Port-Bouët',
      landmarkText: 'Gonzagueville, derrière pharmacie Sainte-Anne, portail bleu',
      contactName: 'Yao Serge',
      contactPhone: '+2250544128933',
      point: { lat: 5.2544, lng: -3.8922 },
    },
  ];

  const walletMovements: WalletMovementRecord[] = [
    { id: 'MOV-1', ownerId: 'CLI-101', label: 'Recharge Wave', amountFcfa: 10000, createdAt: '2026-12-09T08:30:00Z' },
    { id: 'MOV-2', ownerId: 'CLI-101', label: 'Course #BR-240812', amountFcfa: -2650, createdAt: '2026-12-10T11:20:00Z' },
    { id: 'MOV-3', ownerId: 'CLI-101', label: 'Course #BR-240817', amountFcfa: -1300, createdAt: '2026-12-10T16:45:00Z' },
    { id: 'MOV-4', ownerId: 'DRV-001', label: 'Gain net #BR-240812 (Wave)', amountFcfa: 2173, createdAt: '2026-12-10T12:15:00Z' },
    { id: 'MOV-5', ownerId: 'DRV-001', label: 'Gain net #BR-240817 (Wave)', amountFcfa: 1066, createdAt: '2026-12-10T17:10:00Z' },
    { id: 'MOV-6', ownerId: 'DRV-001', label: 'Retrait quotidien vers Wave', amountFcfa: -15000, createdAt: '2026-12-10T19:00:00Z' },
  ];

  const reports: ReportRecord[] = [
    {
      id: 'SUP-401',
      orderId: 'BR-240813',
      orderRef: 'BR-240813',
      reporterId: 'CLI-105',
      reporterName: 'Awa Bamba',
      category: 'Destinataire absent',
      description: 'Le livreur a attendu 12 min devant la mairie d’Abobo sans réponse téléphonique.',
      status: 'ouvert',
      refundFcfa: 0,
      createdAt: '2026-12-11T11:20:00Z',
    },
    {
      id: 'SUP-398',
      orderId: 'BR-240812',
      orderRef: 'BR-240812',
      reporterId: 'CLI-101',
      reporterName: 'Aminata Touré',
      category: 'Retard important',
      description: 'Embouteillage exceptionnel sur le pont, livraison arrivée avec 20 min de retard.',
      status: 'resolu',
      resolution: 'Geste commercial crédité sur le portefeuille client.',
      refundFcfa: 500,
      createdAt: '2026-12-10T14:00:00Z',
    },
  ];

  const orderMessages: Record<string, OrderMessageRecord[]> = {
    'BR-240801': [
      {
        id: 'MSG-240801-1',
        orderId: 'BR-240801',
        senderRole: 'system',
        senderName: 'FastLivrô',
        text: 'Kouassi Konan (4821 CI 01) a accepté votre course.',
        createdAt: new Date(DAY_REF.getTime() - 25 * 60_000).toISOString(),
      },
      {
        id: 'MSG-240801-2',
        orderId: 'BR-240801',
        senderRole: 'livreur',
        senderName: 'Kouassi Konan',
        text: 'Bonjour ! Colis bien récupéré en Zone 4, je suis en route vers Cocody Angré.',
        createdAt: new Date(DAY_REF.getTime() - 15 * 60_000).toISOString(),
      },
    ],
    'BR-240810': [
      {
        id: 'MSG-240810-1',
        orderId: 'BR-240810',
        senderRole: 'livreur',
        senderName: 'Yao Aristide',
        text: "Bonjour, j'arrive à Prima Center dans 4 minutes pour le ramassage.",
        createdAt: new Date(DAY_REF.getTime() - 3 * 60_000).toISOString(),
      },
    ],
  };

  return {
    profiles,
    drivers,
    orders,
    orderMessages,
    excludedDriverIdsByOrder: {},
    savedAddresses,
    walletMovements,
    reports,
    refusedOfferOrderIds: {},
    sessions: {
      client: null,
      livreur: null,
      admin: null,
    },
  };
}
