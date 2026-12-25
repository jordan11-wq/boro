import type { PriceBreakdown, PricingOptions } from '../domain/pricing';
import type { AccountType, DriverStatus, StaffPermission, UserRole } from '../domain/roles';
import type { OrderStatus } from '../domain/status';
import type { VehicleType } from '../domain/vehicles';

export type PaymentMethod =
  | 'especes'
  | 'wave'
  | 'orange_money'
  | 'mtn_momo'
  | 'moov_money'
  | 'portefeuille';

export type Payer = 'expediteur' | 'destinataire';
export type OfferState = 'pending' | 'accepted' | 'refused' | 'expired' | 'cancelled';
export type ReportStatus = 'ouvert' | 'en_cours' | 'resolu';
export type DataSourceMode = 'mock' | 'supabase';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ProfileRecord {
  id: string;
  phone: string;
  fullName: string;
  role: UserRole;
  staffPermission: StaffPermission | null;
  accountType: AccountType;
  shopName?: string;
  commune: string;
  ratingAvg: number;
  createdAt: string;
}

export interface DriverRecord {
  id: string;
  fullName: string;
  phone: string;
  status: DriverStatus;
  vehicleType: VehicleType;
  vehicleBrand: string;
  plate: string;
  commune: string;
  momoNumber: string;
  momoOperator: 'Wave' | 'Orange Money' | 'MTN MoMo' | 'Moov Money';
  emergencyName: string;
  emergencyPhone: string;
  isOnline: boolean;
  location: GeoPoint;
  ratingAvg: number;
  acceptanceRate: number;
  deliveriesCount: number;
  walletBalanceFcfa: number;
  codDebtFcfa: number;
  codLimitFcfa: number;
  depositFcfa: number;
  documents: readonly string[];
  rejectionReason?: string;
  createdAt: string;
}

export interface OrderStopRecord {
  seq: number;
  kind: 'pickup' | 'dropoff';
  commune: string;
  landmarkText: string;
  addressText?: string;
  contactName: string;
  contactPhone: string;
  point: GeoPoint;
}

export interface OrderEventRecord {
  id: string;
  status: OrderStatus;
  actorRole: UserRole;
  note?: string;
  hasPhoto?: boolean;
  createdAt: string;
}

export interface OrderMessageRecord {
  id: string;
  orderId: string;
  senderRole: UserRole | 'system';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  publicRef: string;
  clientId: string;
  clientName: string;
  driverId: string | null;
  driverName: string | null;
  driverPlate: string | null;
  driverRating: number | null;
  vehicleType: VehicleType;
  status: OrderStatus;
  distanceMeters: number;
  durationSeconds: number;
  priceFcfa: number;
  commissionFcfa: number;
  driverEarningFcfa: number;
  platformRevenueFcfa?: number;
  priorityFeeFcfa?: number;
  serviceFeeFcfa?: number;
  priceBreakdown?: PriceBreakdown | null;
  tipFcfa: number;
  codAmountFcfa: number;
  codFeeFcfa: number;
  cancelFeeFcfa: number;
  cancelReason?: string;
  paymentMethod: PaymentMethod;
  payer: Payer;
  category: string;
  note?: string;
  pickup: OrderStopRecord;
  dropoff: OrderStopRecord;
  events: OrderEventRecord[];
  /** Code à 4 chiffres (en mode mock local pour pouvoir tester la remise ; haché en SQL). */
  deliveryCode: string;
  deliveryCodeAttempts: number;
  trackingToken: string;
  needsManual: boolean;
  clientRating?: number;
  createdAt: string;
  acceptedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
}

export interface OfferRecord {
  id: string;
  orderId: string;
  driverId: string;
  wave: number;
  state: OfferState;
  pickupDistanceMeters: number;
  sentAt: string;
  expiresAt: string;
  order: OrderRecord;
}

export interface SavedAddressRecord {
  id: string;
  ownerId: string;
  label: string;
  commune: string;
  landmarkText: string;
  contactName: string;
  contactPhone: string;
  point: GeoPoint;
}

export interface WalletMovementRecord {
  id: string;
  ownerId: string;
  label: string;
  amountFcfa: number;
  createdAt: string;
}

export interface WalletSummary {
  ownerId: string;
  balanceFcfa: number;
  codDebtFcfa: number;
  codLimitFcfa: number;
  codPendingPayoutFcfa: number;
  movements: WalletMovementRecord[];
}

export interface ReportRecord {
  id: string;
  orderId: string;
  orderRef: string;
  reporterId: string;
  reporterName: string;
  category: string;
  description: string;
  status: ReportStatus;
  resolution?: string;
  refundFcfa: number;
  createdAt: string;
}

export interface CreateOrderInput {
  clientId: string;
  vehicleType: VehicleType;
  distanceMeters: number;
  durationSeconds: number;
  pickup: Omit<OrderStopRecord, 'seq' | 'kind'>;
  dropoff: Omit<OrderStopRecord, 'seq' | 'kind'>;
  category?: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  payer?: Payer;
  options?: PricingOptions;
}

export interface CreateSavedAddressInput {
  ownerId: string;
  label: string;
  commune: string;
  landmarkText: string;
  contactName: string;
  contactPhone: string;
  point: GeoPoint;
}

export interface CreateReportInput {
  orderId: string;
  reporterId: string;
  category: string;
  description: string;
  hasPhoto?: boolean;
}

export interface DriverOnboardingInput {
  fullName: string;
  phone: string;
  commune: string;
  vehicleType: VehicleType;
  vehicleBrand: string;
  plate: string;
  momoOperator: DriverRecord['momoOperator'];
  momoNumber: string;
  emergencyName: string;
  emergencyPhone: string;
}

export interface AuthSession {
  user: ProfileRecord;
}

export interface AuthApi {
  getSession(role: UserRole): Promise<AuthSession | null>;
  sendOtp(phone: string): Promise<{ normalizedPhone: string }>;
  verifyOtp(phone: string, code: string, role: UserRole): Promise<AuthSession>;
  updateProfile(
    userId: string,
    patch: Partial<Pick<ProfileRecord, 'fullName' | 'accountType' | 'shopName' | 'commune'>>,
  ): Promise<ProfileRecord>;
  signOut(role: UserRole): Promise<void>;
}

export interface OrdersApi {
  computeQuote(input: {
    vehicleCode: string;
    distanceMeters: number;
    options?: PricingOptions;
    at?: Date;
    driverId?: string;
  }): Promise<PriceBreakdown>;
  listOrders(filters?: {
    clientId?: string;
    driverId?: string;
    status?: OrderStatus;
    query?: string;
  }): Promise<OrderRecord[]>;
  getOrder(idOrRef: string): Promise<OrderRecord | null>;
  getOrderByTrackingToken(token: string): Promise<OrderRecord | null>;
  createOrder(input: CreateOrderInput): Promise<OrderRecord>;
  cancelOrder(idOrRef: string, reason: string): Promise<OrderRecord>;
  addTip(idOrRef: string, tipFcfa: number): Promise<OrderRecord>;
  rateOrder(idOrRef: string, stars: number): Promise<OrderRecord>;
  transitionOrder(
    idOrRef: string,
    toStatus: OrderStatus,
    actorRole: UserRole,
    meta?: { note?: string; hasPhoto?: boolean },
  ): Promise<OrderRecord>;
  verifyDelivery(
    idOrRef: string,
    input: { code: string; hasPhoto: boolean; codConfirmed?: boolean },
  ): Promise<OrderRecord>;
  simulateDriverMatch(idOrRef: string): Promise<OrderRecord>;
  reassignDriver(idOrRef: string, reason?: string): Promise<OrderRecord>;
  listMessages(idOrRef: string): Promise<OrderMessageRecord[]>;
  sendMessage(
    idOrRef: string,
    input: { senderRole: UserRole; senderName: string; text: string },
  ): Promise<OrderMessageRecord>;
  listSavedAddresses(ownerId: string): Promise<SavedAddressRecord[]>;
  addSavedAddress(input: CreateSavedAddressInput): Promise<SavedAddressRecord>;
  deleteSavedAddress(addressId: string): Promise<void>;
  createReport(input: CreateReportInput): Promise<ReportRecord>;
}

export interface DriversApi {
  listDrivers(filters?: { status?: DriverStatus; commune?: string; query?: string }): Promise<DriverRecord[]>;
  getDriver(driverId: string): Promise<DriverRecord | null>;
  setOnline(driverId: string, isOnline: boolean): Promise<DriverRecord>;
  updateLocation(driverId: string, point: GeoPoint, heading?: number): Promise<void>;
  listPendingOffers(driverId: string): Promise<OfferRecord[]>;
  respondOffer(offerId: string, decision: 'accept' | 'refuse'): Promise<OfferRecord>;
  submitOnboarding(input: DriverOnboardingInput): Promise<DriverRecord>;
}

export interface WalletApi {
  getWallet(ownerId: string): Promise<WalletSummary>;
  topUpWallet(ownerId: string, amountFcfa: number, providerLabel: string): Promise<WalletSummary>;
  requestPayout(ownerId: string, amountFcfa: number): Promise<WalletSummary>;
  settleCodDebt(driverId: string, amountFcfa: number): Promise<WalletSummary>;
}

export type AdminNotificationKind = 'new_signup' | 'new_driver' | 'urgent_order' | 'new_report';

export interface AdminNotificationRecord {
  id: string;
  kind: AdminNotificationKind;
  title: string;
  body: string;
  actorPhone?: string;
  actorName?: string;
  targetHref: string;
  readAt?: string;
  createdAt: string;
}

export interface AdminApi {
  listClients(query?: string): Promise<ProfileRecord[]>;
  getClient(clientId: string): Promise<ProfileRecord | null>;
  validateDriver(driverId: string): Promise<DriverRecord>;
  rejectDriver(driverId: string, reason: string): Promise<DriverRecord>;
  suspendDriver(driverId: string, reason: string): Promise<DriverRecord>;
  assignDriver(orderIdOrRef: string, driverId: string): Promise<OrderRecord>;
  listReports(): Promise<ReportRecord[]>;
  getReport(reportId: string): Promise<ReportRecord | null>;
  resolveReport(reportId: string, resolution: string, refundFcfa: number): Promise<ReportRecord>;
  listNotifications(): Promise<AdminNotificationRecord[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
}

export interface BoroDataClient {
  mode: DataSourceMode;
  auth: AuthApi;
  orders: OrdersApi;
  drivers: DriversApi;
  wallet: WalletApi;
  admin: AdminApi;
  subscribeRealtime?: (onChange: () => void) => () => void;
  subscribeAdminRealtime?: (onChange: () => void) => () => void;
  resetMockData?: () => void;
}
