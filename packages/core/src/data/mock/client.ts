import { evaluateClientCancellation } from '../../domain/cancellation';
import { normalizeCiPhone } from '../../domain/phone';
import { computeOrderPrice, computeQuote as computeQuoteLocal } from '../../domain/pricing';
import type { UserRole } from '../../domain/roles';
import { assertOrderTransition, type OrderStatus } from '../../domain/status';
import { createOrderInputSchema, reportInputSchema } from '../../schemas';
import type {
  AdminNotificationRecord,
  BoroDataClient,
  CreateOrderInput,
  CreateReportInput,
  CreateSavedAddressInput,
  DriverOnboardingInput,
  DriverRecord,
  OfferRecord,
  OrderMessageRecord,
  OrderRecord,
  ReportRecord,
  WalletSummary,
} from '../types';
import { ALL_DRIVER_DOCS, createInitialMockDatabase, type MockDatabaseState } from './seed';

export interface MockDataClientOptions {
  storageKey?: string;
  latencyRangeMs?: [number, number];
}

const DEFAULT_STORAGE_KEY = 'boro_mock_db_v1';
const REALTIME_CHANNEL_NAME = 'boro_realtime_v1';

function broadcastRealtimeChange(storageKey: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
      channel.postMessage({ type: 'db_updated', storageKey, at: Date.now() });
      channel.close();
    }
  } catch {
    // Environnements sans BroadcastChannel (tests Node/jsdom)
  }
  try {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('boro:realtime', { detail: { storageKey, at: Date.now() } }),
      );
    }
  } catch {
    // Ignore hors navigateur
  }
}

function hasLocalStorage(): boolean {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage !== null;
  } catch {
    return false;
  }
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createMockDataClient(options: MockDataClientOptions = {}): BoroDataClient {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const [minLatency, maxLatency] = options.latencyRangeMs ?? [250, 600];

  let memoryState: MockDatabaseState | null = null;

  const simulateLatency = async () => {
    if (maxLatency <= 0) return;
    const delta = Math.max(0, maxLatency - minLatency);
    const delay = minLatency + Math.floor(Math.random() * (delta + 1));
    await sleep(delay);
  };

  const normalizeState = (candidate: MockDatabaseState): MockDatabaseState => {
    if (!candidate.orderMessages) {
      candidate.orderMessages = {};
    }
    if (!candidate.excludedDriverIdsByOrder) {
      candidate.excludedDriverIdsByOrder = {};
    }
    return candidate;
  };

  const readState = (): MockDatabaseState => {
    if (hasLocalStorage()) {
      const raw = globalThis.localStorage.getItem(storageKey);
      if (raw) {
        try {
          return normalizeState(JSON.parse(raw) as MockDatabaseState);
        } catch {
          // Données corrompues : on réinitialise proprement
        }
      }
      const seeded = createInitialMockDatabase();
      globalThis.localStorage.setItem(storageKey, JSON.stringify(seeded));
      return seeded;
    }

    if (!memoryState) {
      memoryState = createInitialMockDatabase();
    }
    return normalizeState(memoryState);
  };

  const writeState = (next: MockDatabaseState): void => {
    memoryState = next;
    if (hasLocalStorage()) {
      globalThis.localStorage.setItem(storageKey, JSON.stringify(next));
    }
    broadcastRealtimeChange(storageKey);
  };

  const findOrder = (state: MockDatabaseState, idOrRef: string): OrderRecord | undefined =>
    state.orders.find((o) => o.id === idOrRef || o.publicRef === idOrRef);

  const client: BoroDataClient = {
    mode: 'mock',

    resetMockData() {
      const fresh = createInitialMockDatabase();
      writeState(fresh);
    },

    auth: {
      async getSession(role) {
        await simulateLatency();
        const state = readState();
        const userId = state.sessions[role];
        if (!userId) return null;
        const user = state.profiles.find((p) => p.id === userId);
        return user ? { user } : null;
      },

      async sendOtp(phone) {
        await simulateLatency();
        const normalizedPhone = normalizeCiPhone(phone);
        return { normalizedPhone };
      },

      async verifyOtp(phone, code, role) {
        await simulateLatency();
        const normalizedPhone = normalizeCiPhone(phone);
        if (!/^\d{6}$/.test(code.trim())) {
          throw new Error('Le code SMS doit contenir exactement 6 chiffres.');
        }

        const state = readState();
        let profile = state.profiles.find((p) => p.phone === normalizedPhone && p.role === role);
        if (!profile) {
          profile =
            role === 'client'
              ? {
                  id: `CLI-${Date.now()}`,
                  phone: normalizedPhone,
                  fullName: 'Client FastLivrô',
                  role: 'client',
                  staffPermission: null,
                  accountType: 'particulier',
                  commune: 'Yopougon',
                  ratingAvg: 5,
                  createdAt: new Date().toISOString(),
                }
              : (state.profiles.find((p) => p.role === role) ?? {
                  id: `${role.toUpperCase()}-${Date.now()}`,
                  phone: normalizedPhone,
                  fullName: role === 'livreur' ? 'Nouveau livreur' : 'Admin FastLivrô',
                  role,
                  staffPermission: role === 'admin' ? 'dispatch' : null,
                  accountType: 'particulier',
                  commune: 'Marcory',
                  ratingAvg: 5,
                  createdAt: new Date().toISOString(),
                });
          if (!state.profiles.some((p) => p.id === profile!.id)) {
            state.profiles.push(profile);
          }
        }
        state.sessions[role] = profile.id;
        writeState(state);
        return { user: profile };
      },

      async updateProfile(userId, patch) {
        await simulateLatency();
        const state = readState();
        const profile = state.profiles.find((p) => p.id === userId);
        if (!profile) throw new Error('Profil introuvable.');
        Object.assign(profile, patch);
        writeState(state);
        return profile;
      },

      async signOut(role) {
        await simulateLatency();
        const state = readState();
        state.sessions[role] = null;
        writeState(state);
      },
    },

    orders: {
      async computeQuote({ vehicleCode, distanceMeters, options, at }) {
        await simulateLatency();
        return computeQuoteLocal(vehicleCode, distanceMeters, options, at);
      },

      async listOrders(filters = {}) {
        await simulateLatency();
        const state = readState();
        const q = filters.query?.trim().toLowerCase();
        return state.orders.filter((order) => {
          if (filters.clientId && order.clientId !== filters.clientId) return false;
          if (filters.driverId && order.driverId !== filters.driverId) return false;
          if (filters.status && order.status !== filters.status) return false;
          if (q) {
            const haystack = [
              order.publicRef,
              order.clientName,
              order.driverName ?? '',
              order.pickup.commune,
              order.dropoff.commune,
              order.pickup.landmarkText,
              order.dropoff.landmarkText,
            ]
              .join(' ')
              .toLowerCase();
            if (!haystack.includes(q)) return false;
          }
          return true;
        });
      },

      async getOrder(idOrRef) {
        await simulateLatency();
        const state = readState();
        return findOrder(state, idOrRef) ?? null;
      },

      async getOrderByTrackingToken(token) {
        await simulateLatency();
        const state = readState();
        return (
          state.orders.find((o) => o.trackingToken === token || o.publicRef === token) ??
          state.orders[0] ??
          null
        );
      },

      async createOrder(rawInput: CreateOrderInput) {
        await simulateLatency();
        const parsed = createOrderInputSchema.parse(rawInput);
        const state = readState();
        const profile = state.profiles.find((p) => p.id === parsed.clientId);

        const quote = computeOrderPrice({
          vehicleType: parsed.vehicleType,
          distanceMeters: parsed.distanceMeters,
          options: parsed.options,
          at: new Date(),
        });

        const nextSeq = 240821 + state.orders.length;
        const publicRef = `BR-${nextSeq}`;
        const nowIso = new Date().toISOString();
        const deliveryCode = String(1000 + ((nextSeq * 7919) % 9000));

        const newOrder: OrderRecord = {
          id: publicRef,
          publicRef,
          clientId: parsed.clientId,
          clientName: profile?.fullName ?? parsed.pickup.contactName,
          driverId: null,
          driverName: null,
          driverPlate: null,
          driverRating: null,
          vehicleType: parsed.vehicleType,
          status: 'en_attente',
          distanceMeters: parsed.distanceMeters,
          durationSeconds: parsed.durationSeconds,
          priceFcfa: quote.totalFcfa,
          commissionFcfa: quote.commissionFcfa,
          driverEarningFcfa: quote.driverEarningFcfa,
          platformRevenueFcfa: quote.platformRevenueFcfa,
          priorityFeeFcfa: quote.priorityFeeFcfa,
          serviceFeeFcfa: quote.clientServiceFeeFcfa,
          priceBreakdown: quote,
          tipFcfa: quote.priorityFeeFcfa,
          codAmountFcfa: parsed.options?.codAmountFcfa ?? 0,
          codFeeFcfa: quote.codFeeFcfa,
          cancelFeeFcfa: 0,
          paymentMethod: parsed.paymentMethod,
          payer: parsed.payer,
          category: parsed.category,
          note: parsed.note,
          pickup: {
            seq: 1,
            kind: 'pickup',
            ...parsed.pickup,
          },
          dropoff: {
            seq: 2,
            kind: 'dropoff',
            ...parsed.dropoff,
          },
          events: [
            {
              id: `EVT-${publicRef}-1`,
              status: 'en_attente',
              actorRole: 'client',
              note: `${parsed.pickup.commune} → ${parsed.dropoff.commune}`,
              createdAt: nowIso,
            },
          ],
          deliveryCode,
          deliveryCodeAttempts: 0,
          trackingToken: `demo-${publicRef}`,
          needsManual: false,
          createdAt: nowIso,
        };

        state.orders.unshift(newOrder);
        writeState(state);
        return newOrder;
      },

      async cancelOrder(idOrRef, reason) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');

        const decision = evaluateClientCancellation(order.status, new Date(order.createdAt));
        if (!decision.allowed) {
          throw new Error(decision.reason ?? 'Annulation impossible à ce stade.');
        }

        assertOrderTransition(order.status, 'annule');
        order.status = 'annule';
        order.cancelFeeFcfa = decision.feeFcfa;
        order.cancelReason = reason;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: 'annule',
          actorRole: 'client',
          note: decision.feeFcfa > 0 ? `${reason} (frais ${decision.feeFcfa} FCFA)` : reason,
          createdAt: new Date().toISOString(),
        });

        writeState(state);
        return order;
      },

      async addTip(idOrRef, tipFcfa) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');
        order.tipFcfa += Math.max(0, Math.round(tipFcfa));
        writeState(state);
        return order;
      },

      async rateOrder(idOrRef, stars) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');
        order.clientRating = Math.min(5, Math.max(1, Math.round(stars)));
        writeState(state);
        return order;
      },

      async transitionOrder(idOrRef, toStatus: OrderStatus, actorRole: UserRole, meta = {}) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');

        if (toStatus === 'colis_recupere' && !meta.hasPhoto) {
          throw new Error('La photo du colis au ramassage est obligatoire.');
        }

        assertOrderTransition(order.status, toStatus);
        const nowIso = new Date().toISOString();
        order.status = toStatus;
        if (toStatus === 'colis_recupere') order.pickedUpAt = nowIso;
        if (toStatus === 'livre') order.deliveredAt = nowIso;

        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: toStatus,
          actorRole,
          note: meta.note,
          hasPhoto: meta.hasPhoto,
          createdAt: nowIso,
        });

        writeState(state);
        return order;
      },

      async verifyDelivery(idOrRef, input) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');

        if (!input.hasPhoto) {
          throw new Error('La photo de remise du colis est obligatoire.');
        }
        if (order.codAmountFcfa > 0 && !input.codConfirmed) {
          throw new Error("Veuillez confirmer l'encaissement du montant en espèces.");
        }
        if (order.deliveryCodeAttempts >= 5) {
          throw new Error('Nombre maximal de 5 essais dépassé. Contactez le support FastLivrô.');
        }
        if (input.code.trim() !== order.deliveryCode) {
          order.deliveryCodeAttempts += 1;
          writeState(state);
          throw new Error(
            `Code incorrect (${order.deliveryCodeAttempts}/5 essais). Code démo : ${order.deliveryCode}`,
          );
        }

        assertOrderTransition(order.status, 'livre');
        const nowIso = new Date().toISOString();
        order.status = 'livre';
        order.deliveredAt = nowIso;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: 'livre',
          actorRole: 'livreur',
          note: 'Code à 4 chiffres vérifié + photo de remise enregistrée',
          hasPhoto: true,
          createdAt: nowIso,
        });

        if (order.driverId) {
          const driver = state.drivers.find((d) => d.id === order.driverId);
          if (driver) {
            driver.deliveriesCount += 1;
            const walletDelta =
              order.paymentMethod === 'especes' ? -order.commissionFcfa : order.driverEarningFcfa;
            driver.walletBalanceFcfa += walletDelta;
            if (order.codAmountFcfa > 0) {
              driver.codDebtFcfa += order.codAmountFcfa;
            }
            state.walletMovements.unshift({
              id: `MOV-${Date.now()}`,
              ownerId: driver.id,
              label:
                order.paymentMethod === 'especes'
                  ? `Commission espèces #${order.publicRef}`
                  : `Gain net #${order.publicRef}`,
              amountFcfa: walletDelta,
              createdAt: nowIso,
            });
          }
        }

        writeState(state);
        return order;
      },

      async simulateDriverMatch(idOrRef) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');
        if (order.status !== 'en_attente') return order;

        const excluded = new Set(state.excludedDriverIdsByOrder[order.id] ?? []);
        const driver =
          state.drivers.find((d) => d.status === 'valide' && d.isOnline && !excluded.has(d.id)) ??
          state.drivers.find((d) => d.status === 'valide' && !excluded.has(d.id)) ??
          state.drivers.find((d) => d.status === 'valide' && d.isOnline) ??
          state.drivers.find((d) => d.status === 'valide');
        if (!driver) throw new Error('Aucun livreur disponible à proximité.');

        assertOrderTransition(order.status, 'livreur_trouve');
        const nowIso = new Date().toISOString();
        order.status = 'livreur_trouve';
        order.driverId = driver.id;
        order.driverName = driver.fullName;
        order.driverPlate = driver.plate;
        order.driverRating = driver.ratingAvg;
        order.needsManual = false;
        order.acceptedAt = nowIso;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: 'livreur_trouve',
          actorRole: 'livreur',
          note: `${driver.fullName} · ${driver.plate}`,
          createdAt: nowIso,
        });

        const thread = state.orderMessages[order.id] ?? [];
        thread.push({
          id: `MSG-${order.publicRef}-${Date.now()}`,
          orderId: order.id,
          senderRole: 'livreur',
          senderName: driver.fullName,
          text: `Bonjour ! Je suis en route vers ${order.pickup.commune} (${order.pickup.landmarkText}).`,
          createdAt: nowIso,
        });
        state.orderMessages[order.id] = thread;

        writeState(state);
        return order;
      },

      async reassignDriver(idOrRef, reason = 'Changement de livreur demandé par le client') {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');
        if (order.status !== 'livreur_trouve') {
          throw new Error(
            'Le changement de livreur est possible uniquement avant l’arrivée au point de ramassage.',
          );
        }

        assertOrderTransition(order.status, 'en_attente');
        const previousDriverId = order.driverId;
        const previousDriverName = order.driverName;
        if (previousDriverId) {
          const currentExcluded = state.excludedDriverIdsByOrder[order.id] ?? [];
          if (!currentExcluded.includes(previousDriverId)) {
            state.excludedDriverIdsByOrder[order.id] = [...currentExcluded, previousDriverId];
          }
        }

        const nowIso = new Date().toISOString();
        order.status = 'en_attente';
        order.driverId = null;
        order.driverName = null;
        order.driverPlate = null;
        order.driverRating = null;
        order.acceptedAt = undefined;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: 'en_attente',
          actorRole: 'client',
          note: previousDriverName
            ? `${reason} (ancien livreur : ${previousDriverName})`
            : reason,
          createdAt: nowIso,
        });

        const thread = state.orderMessages[order.id] ?? [];
        thread.push({
          id: `MSG-${order.publicRef}-${Date.now()}`,
          orderId: order.id,
          senderRole: 'system',
          senderName: 'FastLivrô',
          text: 'Recherche d’un nouveau livreur proche en cours…',
          createdAt: nowIso,
        });
        state.orderMessages[order.id] = thread;

        writeState(state);
        return order;
      },

      async listMessages(idOrRef) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) return [];
        return state.orderMessages[order.id] ?? [];
      },

      async sendMessage(idOrRef, input) {
        await simulateLatency();
        const text = input.text.trim();
        if (!text) {
          throw new Error('Le message ne peut pas être vide.');
        }

        const state = readState();
        const order = findOrder(state, idOrRef);
        if (!order) throw new Error('Commande introuvable.');

        const nowIso = new Date().toISOString();
        const msg: OrderMessageRecord = {
          id: `MSG-${order.publicRef}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          orderId: order.id,
          senderRole: input.senderRole,
          senderName: input.senderName.trim() || 'Client FastLivrô',
          text,
          createdAt: nowIso,
        };

        const thread = state.orderMessages[order.id] ?? [];
        thread.push(msg);
        state.orderMessages[order.id] = thread;
        writeState(state);

        // En mode local, simule une réponse réaliste et rapide du livreur assigné
        if (input.senderRole === 'client' && order.driverName && typeof setTimeout !== 'undefined') {
          const driverName = order.driverName;
          const orderKey = order.id;
          const lower = text.toLowerCase();
          const autoReply = lower.includes('portail') || lower.includes('devant')
            ? 'Super, merci ! J’arrive devant le portail dans quelques instants.'
            : lower.includes('appel')
              ? 'Bien reçu, je vous appelle dès que je suis sur place.'
              : lower.includes('merci')
                ? 'Avec plaisir ! À très vite pour la remise sécurisée.'
                : `Bien reçu ! Je suis en route vers ${order.status === 'en_route' ? order.dropoff.commune : order.pickup.commune}, je vous tiens informé.`;

          setTimeout(() => {
            const latest = readState();
            const currentOrder = findOrder(latest, orderKey);
            if (!currentOrder || !currentOrder.driverName) return;
            const currentThread = latest.orderMessages[orderKey] ?? [];
            currentThread.push({
              id: `MSG-${currentOrder.publicRef}-${Date.now()}-R`,
              orderId: orderKey,
              senderRole: 'livreur',
              senderName: driverName,
              text: autoReply,
              createdAt: new Date().toISOString(),
            });
            latest.orderMessages[orderKey] = currentThread;
            writeState(latest);
          }, 700);
        }

        return msg;
      },

      async listSavedAddresses(ownerId) {
        await simulateLatency();
        const state = readState();
        return state.savedAddresses.filter((a) => a.ownerId === ownerId);
      },

      async addSavedAddress(input: CreateSavedAddressInput) {
        await simulateLatency();
        const state = readState();
        const normalizedPhone = normalizeCiPhone(input.contactPhone);
        const created = {
          ...input,
          contactPhone: normalizedPhone,
          id: `ADR-${Date.now()}`,
        };
        state.savedAddresses.unshift(created);
        writeState(state);
        return created;
      },

      async deleteSavedAddress(addressId) {
        await simulateLatency();
        const state = readState();
        state.savedAddresses = state.savedAddresses.filter((a) => a.id !== addressId);
        writeState(state);
      },

      async createReport(rawInput: CreateReportInput) {
        await simulateLatency();
        const parsed = reportInputSchema.parse(rawInput);
        const state = readState();
        const order = findOrder(state, parsed.orderId);
        const reporter = state.profiles.find((p) => p.id === parsed.reporterId);
        const report: ReportRecord = {
          id: `SUP-${402 + state.reports.length}`,
          orderId: order?.id ?? parsed.orderId,
          orderRef: order?.publicRef ?? parsed.orderId,
          reporterId: parsed.reporterId,
          reporterName: reporter?.fullName ?? 'Client FastLivrô',
          category: parsed.category,
          description: parsed.description,
          status: 'ouvert',
          refundFcfa: 0,
          createdAt: new Date().toISOString(),
        };
        state.reports.unshift(report);
        writeState(state);
        return report;
      },
    },

    drivers: {
      async listDrivers(filters = {}) {
        await simulateLatency();
        const state = readState();
        const q = filters.query?.trim().toLowerCase();
        return state.drivers.filter((d) => {
          if (filters.status && d.status !== filters.status) return false;
          if (filters.commune && d.commune !== filters.commune) return false;
          if (q) {
            const hay = `${d.fullName} ${d.phone} ${d.plate} ${d.vehicleBrand} ${d.commune}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
      },

      async getDriver(driverId) {
        await simulateLatency();
        const state = readState();
        return state.drivers.find((d) => d.id === driverId) ?? null;
      },

      async setOnline(driverId, isOnline) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) throw new Error('Livreur introuvable.');
        if (isOnline && driver.status !== 'valide') {
          throw new Error('Seul un livreur validé peut passer En ligne.');
        }
        driver.isOnline = isOnline;
        writeState(state);
        return driver;
      },

      async updateLocation(driverId, point) {
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) return;
        driver.location = { lat: point.lat, lng: point.lng };
        writeState(state);
      },

      async listPendingOffers(driverId) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver || driver.status !== 'valide') return [];

        const refused = new Set(state.refusedOfferOrderIds[driverId] ?? []);
        const pendingOrders = state.orders.filter(
          (o) =>
            o.status === 'en_attente' &&
            !refused.has(o.id) &&
            (o.codAmountFcfa === 0 || driver.codDebtFcfa + o.codAmountFcfa <= driver.codLimitFcfa),
        );

        const now = Date.now();
        return pendingOrders.map((order, idx): OfferRecord => ({
          id: `OFF-${driverId}-${order.id}`,
          orderId: order.id,
          driverId,
          wave: 1,
          state: 'pending',
          pickupDistanceMeters: 1200 + idx * 450,
          sentAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 20_000).toISOString(),
          order,
        }));
      },

      async respondOffer(offerId, decision) {
        await simulateLatency();
        const state = readState();
        const parts = offerId.split('-');
        const driverId = parts.length >= 4 ? `${parts[1]}-${parts[2]}` : 'DRV-001';
        const orderId = parts.length >= 5 ? parts.slice(3).join('-') : offerId;

        const driver = state.drivers.find((d) => d.id === driverId);
        const order = findOrder(state, orderId);
        if (!driver || !order) throw new Error('Proposition introuvable ou expirée.');

        const nowIso = new Date().toISOString();
        if (decision === 'refuse') {
          const list = state.refusedOfferOrderIds[driverId] ?? [];
          if (!list.includes(order.id)) {
            state.refusedOfferOrderIds[driverId] = [...list, order.id];
          }
          driver.acceptanceRate = Math.max(50, driver.acceptanceRate - 1);
          writeState(state);
          return {
            id: offerId,
            orderId: order.id,
            driverId,
            wave: 1,
            state: 'refused',
            pickupDistanceMeters: 1400,
            sentAt: nowIso,
            expiresAt: nowIso,
            order,
          };
        }

        if (order.status !== 'en_attente') {
          throw new Error('Cette course a déjà été prise par un autre livreur.');
        }

        assertOrderTransition(order.status, 'livreur_trouve');
        order.status = 'livreur_trouve';
        order.driverId = driver.id;
        order.driverName = driver.fullName;
        order.driverPlate = driver.plate;
        order.driverRating = driver.ratingAvg;
        order.needsManual = false;
        order.acceptedAt = nowIso;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: 'livreur_trouve',
          actorRole: 'livreur',
          note: `${driver.fullName} · ${driver.plate}`,
          createdAt: nowIso,
        });

        writeState(state);
        return {
          id: offerId,
          orderId: order.id,
          driverId,
          wave: 1,
          state: 'accepted',
          pickupDistanceMeters: 1400,
          sentAt: nowIso,
          expiresAt: nowIso,
          order,
        };
      },

      async submitOnboarding(input: DriverOnboardingInput) {
        await simulateLatency();
        const state = readState();
        const phone = normalizeCiPhone(input.phone);
        const momoNumber = normalizeCiPhone(input.momoNumber);
        const emergencyPhone = normalizeCiPhone(input.emergencyPhone);

        const driver: DriverRecord = {
          id: `DRV-${String(state.drivers.length + 1).padStart(3, '0')}`,
          fullName: input.fullName,
          phone,
          status: 'en_attente',
          vehicleType: input.vehicleType,
          vehicleBrand: input.vehicleBrand,
          plate: input.plate,
          commune: input.commune,
          momoNumber,
          momoOperator: input.momoOperator,
          emergencyName: input.emergencyName,
          emergencyPhone,
          isOnline: false,
          location: { lat: 5.31, lng: -4.0 },
          ratingAvg: 5,
          acceptanceRate: 100,
          deliveriesCount: 0,
          walletBalanceFcfa: 0,
          codDebtFcfa: 0,
          codLimitFcfa: 50000,
          depositFcfa: 0,
          documents: ALL_DRIVER_DOCS,
          createdAt: new Date().toISOString(),
        };

        state.drivers.unshift(driver);
        writeState(state);
        return driver;
      },
    },

    wallet: {
      async getWallet(ownerId): Promise<WalletSummary> {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === ownerId);
        const movements = state.walletMovements.filter((m) => m.ownerId === ownerId);

        if (driver) {
          return {
            ownerId,
            balanceFcfa: driver.walletBalanceFcfa,
            codDebtFcfa: driver.codDebtFcfa,
            codLimitFcfa: driver.codLimitFcfa,
            codPendingPayoutFcfa: 0,
            movements,
          };
        }

        const balanceFcfa = movements.reduce((sum, m) => sum + m.amountFcfa, 0);
        const codPendingPayoutFcfa = state.orders
          .filter((o) => o.clientId === ownerId && o.codAmountFcfa > 0 && o.status === 'livre')
          .reduce((sum, o) => sum + Math.max(0, o.codAmountFcfa - o.codFeeFcfa), 0);

        return {
          ownerId,
          balanceFcfa,
          codDebtFcfa: 0,
          codLimitFcfa: 0,
          codPendingPayoutFcfa,
          movements,
        };
      },

      async topUpWallet(ownerId, amountFcfa, providerLabel) {
        await simulateLatency();
        const state = readState();
        const amount = Math.max(0, Math.round(amountFcfa));
        if (amount < 500) {
          throw new Error('Le montant minimum de recharge est de 500 FCFA.');
        }
        const driver = state.drivers.find((d) => d.id === ownerId);
        if (driver) {
          driver.walletBalanceFcfa += amount;
        }
        state.walletMovements.unshift({
          id: `MOV-${Date.now()}`,
          ownerId,
          label: `Recharge ${providerLabel}`,
          amountFcfa: amount,
          createdAt: new Date().toISOString(),
        });
        writeState(state);
        return client.wallet.getWallet(ownerId);
      },

      async requestPayout(ownerId, amountFcfa) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === ownerId);
        if (!driver) throw new Error('Portefeuille livreur introuvable.');
        if (amountFcfa <= 0 || amountFcfa > driver.walletBalanceFcfa) {
          throw new Error('Solde insuffisant pour ce retrait.');
        }

        driver.walletBalanceFcfa -= amountFcfa;
        state.walletMovements.unshift({
          id: `MOV-${Date.now()}`,
          ownerId,
          label: `Retrait vers ${driver.momoOperator}`,
          amountFcfa: -amountFcfa,
          createdAt: new Date().toISOString(),
        });
        writeState(state);
        return client.wallet.getWallet(ownerId);
      },

      async settleCodDebt(driverId, amountFcfa) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) throw new Error('Livreur introuvable.');
        const settled = Math.min(driver.codDebtFcfa, Math.max(0, amountFcfa));
        driver.codDebtFcfa -= settled;
        state.walletMovements.unshift({
          id: `MOV-${Date.now()}`,
          ownerId: driverId,
          label: 'Reversement encaissement par Wave',
          amountFcfa: 0,
          createdAt: new Date().toISOString(),
        });
        writeState(state);
        return client.wallet.getWallet(driverId);
      },
    },

    admin: {
      async listClients(query) {
        await simulateLatency();
        const state = readState();
        const q = query?.trim().toLowerCase();
        return state.profiles.filter((p) => {
          if (p.role !== 'client') return false;
          if (!q) return true;
          return `${p.fullName} ${p.phone} ${p.shopName ?? ''} ${p.commune}`.toLowerCase().includes(q);
        });
      },

      async getClient(clientId) {
        await simulateLatency();
        const state = readState();
        return state.profiles.find((p) => p.id === clientId && p.role === 'client') ?? null;
      },

      async validateDriver(driverId) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) throw new Error('Livreur introuvable.');
        driver.status = 'valide';
        driver.rejectionReason = undefined;
        writeState(state);
        return driver;
      },

      async rejectDriver(driverId, reason) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) throw new Error('Livreur introuvable.');
        driver.status = 'refuse';
        driver.isOnline = false;
        driver.rejectionReason = reason.trim() || 'Pièce justificative non conforme';
        writeState(state);
        return driver;
      },

      async suspendDriver(driverId, reason) {
        await simulateLatency();
        const state = readState();
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!driver) throw new Error('Livreur introuvable.');
        driver.status = 'suspendu';
        driver.isOnline = false;
        driver.rejectionReason = reason.trim() || 'Suspension administrative';
        writeState(state);
        return driver;
      },

      async assignDriver(orderIdOrRef, driverId) {
        await simulateLatency();
        const state = readState();
        const order = findOrder(state, orderIdOrRef);
        const driver = state.drivers.find((d) => d.id === driverId);
        if (!order) throw new Error('Commande introuvable.');
        if (!driver || driver.status !== 'valide') {
          throw new Error('Seul un livreur validé peut être attribué.');
        }

        const nowIso = new Date().toISOString();
        if (order.status === 'en_attente') {
          assertOrderTransition(order.status, 'livreur_trouve');
          order.status = 'livreur_trouve';
        }
        order.driverId = driver.id;
        order.driverName = driver.fullName;
        order.driverPlate = driver.plate;
        order.driverRating = driver.ratingAvg;
        order.needsManual = false;
        order.acceptedAt = nowIso;
        order.events.push({
          id: `EVT-${order.publicRef}-${Date.now()}`,
          status: order.status,
          actorRole: 'admin',
          note: `Attribution manuelle à ${driver.fullName} (${driver.plate})`,
          createdAt: nowIso,
        });

        writeState(state);
        return order;
      },

      async listReports() {
        await simulateLatency();
        const state = readState();
        return state.reports;
      },

      async getReport(reportId) {
        await simulateLatency();
        const state = readState();
        return state.reports.find((r) => r.id === reportId) ?? null;
      },

      async resolveReport(reportId, resolution, refundFcfa) {
        await simulateLatency();
        const state = readState();
        const report = state.reports.find((r) => r.id === reportId);
        if (!report) throw new Error('Signalement introuvable.');
        report.status = 'resolu';
        report.resolution = resolution;
        report.refundFcfa = Math.max(0, Math.round(refundFcfa));

        if (report.refundFcfa > 0) {
          state.walletMovements.unshift({
            id: `MOV-${Date.now()}`,
            ownerId: report.reporterId,
            label: `Remboursement litige #${report.orderRef}`,
            amountFcfa: report.refundFcfa,
            createdAt: new Date().toISOString(),
          });
        }
        writeState(state);
        return report;
      },

      async listNotifications(): Promise<AdminNotificationRecord[]> {
        await simulateLatency();
        const state = readState();
        return state.adminNotifications ?? [];
      },

      async markNotificationRead(notificationId: string) {
        await simulateLatency();
        const state = readState();
        const list = state.adminNotifications ?? [];
        const item = list.find((n) => n.id === notificationId);
        if (item && !item.readAt) {
          item.readAt = new Date().toISOString();
          state.adminNotifications = list;
          writeState(state);
        }
      },

      async markAllNotificationsRead() {
        await simulateLatency();
        const state = readState();
        const now = new Date().toISOString();
        state.adminNotifications = (state.adminNotifications ?? []).map((n) => ({
          ...n,
          readAt: n.readAt ?? now,
        }));
        writeState(state);
      },
    },
  };

  return client;
}
