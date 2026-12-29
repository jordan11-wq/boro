import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { normalizeCiPhone } from '../../domain/phone';
import { computeQuote as computeQuoteLocal, type PriceBreakdown } from '../../domain/pricing';
import type { UserRole } from '../../domain/roles';
import type { OrderStatus } from '../../domain/status';
import { subscribeToAdminRealtime, subscribeToClientRealtime } from '../../realtime';
import { createOrderInputSchema, reportInputSchema } from '../../schemas';
import type { Database, Json } from '../../types/database';
import type {
  AdminNotificationRecord,
  BoroDataClient,
  CreateOrderInput,
  CreateReportInput,
  CreateSavedAddressInput,
  DriverOnboardingInput,
  DriverRecord,
  GeoPoint,
  OfferRecord,
  OrderEventRecord,
  OrderMessageRecord,
  OrderRecord,
  OrderStopRecord,
  ProfileRecord,
  ReportRecord,
  SavedAddressRecord,
  WalletMovementRecord,
  WalletSummary,
} from '../types';

export interface SupabaseDataClientOptions {
  url?: string;
  anonKey?: string;
  client?: SupabaseClient<Database>;
}

const DEFAULT_ABIDJAN_POINT: GeoPoint = { lat: 5.3364, lng: -4.0267 };

function parseGeographyPoint(raw: unknown): GeoPoint {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.lat === 'number' && typeof obj.lng === 'number') {
      return { lat: obj.lat, lng: obj.lng };
    }
    if (Array.isArray(obj.coordinates) && obj.coordinates.length >= 2) {
      const lng = Number(obj.coordinates[0]);
      const lat = Number(obj.coordinates[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }
  }
  if (typeof raw === 'string') {
    const match = raw.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/i);
    if (match) {
      const lng = Number(match[1]);
      const lat = Number(match[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }
  }
  return DEFAULT_ABIDJAN_POINT;
}

function toWktPoint(point: GeoPoint): string {
  return `SRID=4326;POINT(${point.lng} ${point.lat})`;
}

function mapProfile(row: Database['public']['Tables']['profiles']['Row']): ProfileRecord {
  return {
    id: row.id,
    phone: row.phone,
    fullName: row.full_name,
    role: row.role,
    staffPermission: row.staff_permission,
    accountType: row.account_type,
    shopName: row.shop_name ?? undefined,
    commune: row.commune,
    ratingAvg: Number(row.rating_avg),
    createdAt: row.created_at,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function resolveSupabaseCredentials(options?: SupabaseDataClientOptions): {
  url: string;
  anonKey: string;
} | null {
  const url =
    options?.url ??
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined);
  const anonKey =
    options?.anonKey ??
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined);

  if (!url?.trim() || !anonKey?.trim()) {
    return null;
  }
  return { url: url.trim(), anonKey: anonKey.trim() };
}

export function createSupabaseBrowserClient(
  options?: SupabaseDataClientOptions,
): SupabaseClient<Database> {
  if (options?.client) return options.client;
  const creds = resolveSupabaseCredentials(options);
  if (!creds) {
    throw new Error('Service Supabase non configuré sur cet environnement.');
  }
  return createClient<Database>(creds.url, creds.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export interface BoroSupabaseDataClient extends BoroDataClient {
  supabase: SupabaseClient<Database>;
}

export function createSupabaseDataClient(
  options?: SupabaseDataClientOptions,
): BoroSupabaseDataClient {
  const supabase = createSupabaseBrowserClient(options);

  const resolveOrderRow = async (
    idOrRef: string,
  ): Promise<Database['public']['Tables']['orders']['Row'] | null> => {
    const query = supabase.from('orders').select('*');
    const { data, error } = isUuid(idOrRef)
      ? await query.eq('id', idOrRef).maybeSingle()
      : await query.eq('public_ref', idOrRef).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  };

  const hydrateOrders = async (
    rows: Database['public']['Tables']['orders']['Row'][],
  ): Promise<OrderRecord[]> => {
    if (rows.length === 0) return [];
    const orderIds = rows.map((r) => r.id);
    const clientIds = Array.from(new Set(rows.map((r) => r.client_id)));

    const [stopsRes, eventsRes, clientsRes, driversRes] = await Promise.all([
      supabase.from('order_stops').select('*').in('order_id', orderIds).order('seq', { ascending: true }),
      supabase
        .from('order_events')
        .select('*')
        .in('order_id', orderIds)
        .order('created_at', { ascending: true }),
      supabase.from('profiles').select('id, full_name').in('id', clientIds),
      supabase.rpc('get_assigned_drivers_public', { p_order_ids: orderIds }),
    ]);

    const stopsByOrder = new Map<string, OrderStopRecord[]>();
    for (const s of stopsRes.data ?? []) {
      const list = stopsByOrder.get(s.order_id) ?? [];
      list.push({
        seq: s.seq,
        kind: s.kind,
        commune: s.commune,
        landmarkText: s.landmark_text,
        addressText: s.address_text ?? undefined,
        contactName: s.contact_name,
        contactPhone: s.contact_phone,
        point: parseGeographyPoint(s.point),
      });
      stopsByOrder.set(s.order_id, list);
    }

    const eventsByOrder = new Map<string, OrderEventRecord[]>();
    for (const ev of eventsRes.data ?? []) {
      const list = eventsByOrder.get(ev.order_id) ?? [];
      list.push({
        id: ev.id,
        status: ev.status,
        actorRole: ev.actor_role,
        note: ev.note ?? undefined,
        hasPhoto: Boolean(ev.photo_path),
        createdAt: ev.created_at,
      });
      eventsByOrder.set(ev.order_id, list);
    }

    const clientNames = new Map<string, string>();
    for (const c of clientsRes.data ?? []) {
      clientNames.set(c.id, c.full_name);
    }

    const driverByOrder = new Map<
      string,
      Database['public']['Views']['assigned_driver_public']['Row']
    >();
    for (const d of driversRes.data ?? []) {
      driverByOrder.set(d.order_id, d);
    }

    return rows.map((row): OrderRecord => {
      const stops = stopsByOrder.get(row.id) ?? [];
      const pickup: OrderStopRecord = stops[0] ?? {
        seq: 1,
        kind: 'pickup',
        commune: 'Abidjan',
        landmarkText: 'Point de ramassage',
        contactName: clientNames.get(row.client_id) ?? 'Client FastLivrô',
        contactPhone: '+2250700000000',
        point: DEFAULT_ABIDJAN_POINT,
      };
      const dropoff: OrderStopRecord = stops[stops.length - 1] ?? {
        seq: 2,
        kind: 'dropoff',
        commune: 'Abidjan',
        landmarkText: 'Point de livraison',
        contactName: 'Destinataire',
        contactPhone: '+2250700000000',
        point: DEFAULT_ABIDJAN_POINT,
      };
      const driver = driverByOrder.get(row.id);

      return {
        id: row.id,
        publicRef: row.public_ref,
        clientId: row.client_id,
        clientName: clientNames.get(row.client_id) ?? pickup.contactName,
        driverId: row.driver_id,
        driverName: driver?.full_name ?? null,
        driverPlate: driver?.plate ?? null,
        driverRating: driver ? Number(driver.rating_avg) : null,
        vehicleType: row.vehicle_type,
        status: row.status,
        distanceMeters: row.distance_m,
        durationSeconds: row.duration_s,
        priceFcfa: Number(row.price_fcfa),
        commissionFcfa: Number(row.commission_fcfa),
        driverEarningFcfa: Number(row.driver_earning_fcfa),
        platformRevenueFcfa:
          row.platform_revenue_fcfa !== undefined ? Number(row.platform_revenue_fcfa) : undefined,
        priorityFeeFcfa:
          row.priority_fee_fcfa !== undefined ? Number(row.priority_fee_fcfa) : undefined,
        serviceFeeFcfa:
          row.service_fee_fcfa !== undefined ? Number(row.service_fee_fcfa) : undefined,
        priceBreakdown: (row.price_breakdown as unknown as PriceBreakdown | null) ?? null,
        tipFcfa: Number(row.tip_fcfa),
        codAmountFcfa: Number(row.cod_amount_fcfa),
        codFeeFcfa: Number(row.cod_fee_fcfa),
        cancelFeeFcfa: Number(row.cancel_fee_fcfa),
        cancelReason: row.cancel_reason ?? undefined,
        paymentMethod: row.payment_method,
        payer: row.payer,
        category: row.category,
        note: row.note ?? undefined,
        pickup,
        dropoff,
        events: eventsByOrder.get(row.id) ?? [],
        deliveryCode: '••••',
        deliveryCodeAttempts: row.delivery_code_attempts,
        trackingToken: row.tracking_token,
        needsManual: row.needs_manual,
        createdAt: row.created_at,
        acceptedAt: row.accepted_at ?? undefined,
        pickedUpAt: row.picked_up_at ?? undefined,
        deliveredAt: row.delivered_at ?? undefined,
      };
    });
  };

  const client: BoroSupabaseDataClient = {
    mode: 'supabase',
    supabase,
    subscribeRealtime(onChange) {
      return subscribeToClientRealtime(supabase, onChange);
    },
    subscribeAdminRealtime(onChange) {
      return subscribeToAdminRealtime(supabase, onChange);
    },

    auth: {
      async getSession(role) {
        const { data: userRes, error: authErr } = await supabase.auth.getUser();
        if (authErr || !userRes.user) return null;

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userRes.user.id)
          .maybeSingle();

        if (error || !profile) return null;
        if (role === 'admin' && profile.role !== 'admin') return null;
        return { user: mapProfile(profile) };
      },

      async sendOtp(phone) {
        const normalizedPhone = normalizeCiPhone(phone);
        const { error } = await supabase.auth.signInWithOtp({ phone: normalizedPhone });
        if (error) throw new Error(error.message);
        return { normalizedPhone };
      },

      async verifyOtp(phone, code, role) {
        const normalizedPhone = normalizeCiPhone(phone);
        const { data, error } = await supabase.auth.verifyOtp({
          phone: normalizedPhone,
          token: code.trim(),
          type: 'sms',
        });
        if (error || !data.user) {
          throw new Error(error?.message ?? 'Code SMS invalide ou expiré.');
        }

        const { data: profile, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profErr || !profile) {
          throw new Error('Profil utilisateur introuvable.');
        }
        if (role === 'admin' && profile.role !== 'admin') {
          await supabase.auth.signOut();
          throw new Error('Accès réservé aux administrateurs FastLivrô.');
        }
        return { user: mapProfile(profile) };
      },

      async updateProfile(userId, patch) {
        const { data, error } = await supabase
          .from('profiles')
          .update({
            full_name: patch.fullName,
            account_type: patch.accountType,
            shop_name: patch.shopName ?? null,
            commune: patch.commune,
          })
          .eq('id', userId)
          .select('*')
          .single();

        if (error || !data) throw new Error(error?.message ?? 'Mise à jour du profil impossible.');
        return mapProfile(data);
      },

      async signOut() {
        await supabase.auth.signOut();
      },
    },

    orders: {
      async computeQuote({ vehicleCode, distanceMeters, options, at, driverId }) {
        const { data, error } = await supabase.rpc('compute_quote', {
          p_vehicle_code: vehicleCode,
          p_distance_m: Math.max(0, Math.round(distanceMeters)),
          p_options: (options ?? {}) as unknown as Json,
          p_at: at ? at.toISOString() : null,
          p_driver_id: driverId ?? null,
        });
        if (!error && data && typeof data === 'object') {
          return data as unknown as PriceBreakdown;
        }
        return computeQuoteLocal(vehicleCode, distanceMeters, options, at);
      },

      async listOrders(filters = {}) {
        let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
        if (filters.clientId) query = query.eq('client_id', filters.clientId);
        if (filters.driverId) query = query.eq('driver_id', filters.driverId);
        if (filters.status) query = query.eq('status', filters.status);

        const { data, error } = await query;
        if (error) throw new Error(error.message);

        const hydrated = await hydrateOrders(data ?? []);
        const q = filters.query?.trim().toLowerCase();
        if (!q) return hydrated;
        return hydrated.filter((o) =>
          `${o.publicRef} ${o.clientName} ${o.driverName ?? ''} ${o.pickup.commune} ${o.dropoff.commune}`
            .toLowerCase()
            .includes(q),
        );
      },

      async getOrder(idOrRef) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) return null;
        const [hydrated] = await hydrateOrders([row]);
        return hydrated ?? null;
      },

      async getOrderByTrackingToken(token) {
        const { data, error } = await supabase.rpc('get_tracking', { p_token: token });
        if (error || !data || typeof data !== 'object') return null;

        const d = data as Record<string, unknown>;
        const pickupObj = (d.pickup ?? {}) as Record<string, unknown>;
        const dropoffObj = (d.dropoff ?? {}) as Record<string, unknown>;
        const rawEvents = Array.isArray(d.events) ? d.events : [];

        return {
          id: String(d.public_ref ?? token),
          publicRef: String(d.public_ref ?? token),
          clientId: '',
          clientName: 'Expéditeur FastLivrô',
          driverId: d.driver_first_name ? 'assigned' : null,
          driverName: d.driver_first_name ? String(d.driver_first_name) : null,
          driverPlate: d.driver_plate ? String(d.driver_plate) : null,
          driverRating: null,
          vehicleType: (d.vehicle_type as OrderRecord['vehicleType']) ?? 'moto',
          status: (d.status as OrderStatus) ?? 'en_route',
          distanceMeters: Number(d.distance_m ?? 0),
          durationSeconds: 900,
          priceFcfa: 0,
          commissionFcfa: 0,
          driverEarningFcfa: 0,
          tipFcfa: 0,
          codAmountFcfa: 0,
          codFeeFcfa: 0,
          cancelFeeFcfa: 0,
          paymentMethod: 'especes',
          payer: 'expediteur',
          category: 'Colis',
          pickup: {
            seq: 1,
            kind: 'pickup',
            commune: String(pickupObj.commune ?? 'Abidjan'),
            landmarkText: String(pickupObj.commune ?? 'Point de ramassage'),
            contactName: 'Expéditeur',
            contactPhone: '',
            point: {
              lat: Number(pickupObj.lat ?? DEFAULT_ABIDJAN_POINT.lat),
              lng: Number(pickupObj.lng ?? DEFAULT_ABIDJAN_POINT.lng),
            },
          },
          dropoff: {
            seq: 2,
            kind: 'dropoff',
            commune: String(dropoffObj.commune ?? 'Abidjan'),
            landmarkText: String(dropoffObj.commune ?? 'Point de livraison'),
            contactName: 'Destinataire',
            contactPhone: '',
            point: {
              lat: Number(dropoffObj.lat ?? DEFAULT_ABIDJAN_POINT.lat),
              lng: Number(dropoffObj.lng ?? DEFAULT_ABIDJAN_POINT.lng),
            },
          },
          events: rawEvents.map((ev, idx) => {
            const item = ev as Record<string, unknown>;
            return {
              id: `PUB-${idx}`,
              status: item.status as OrderStatus,
              actorRole: 'livreur',
              createdAt: String(item.created_at ?? new Date().toISOString()),
            };
          }),
          deliveryCode: '••••',
          deliveryCodeAttempts: 0,
          trackingToken: token,
          needsManual: false,
          createdAt: new Date().toISOString(),
        };
      },

      async createOrder(rawInput: CreateOrderInput) {
        const parsed = createOrderInputSchema.parse(rawInput);
        const stopsPayload: Json = [
          {
            commune: parsed.pickup.commune,
            landmarkText: parsed.pickup.landmarkText,
            addressText: parsed.pickup.addressText ?? null,
            contactName: parsed.pickup.contactName,
            contactPhone: parsed.pickup.contactPhone,
            point: parsed.pickup.point,
          },
          {
            commune: parsed.dropoff.commune,
            landmarkText: parsed.dropoff.landmarkText,
            addressText: parsed.dropoff.addressText ?? null,
            contactName: parsed.dropoff.contactName,
            contactPhone: parsed.dropoff.contactPhone,
            point: parsed.dropoff.point,
          },
        ];

        const { data, error } = await supabase.rpc('create_and_dispatch_order', {
          p_vehicle: parsed.vehicleType,
          p_distance_m: parsed.distanceMeters,
          p_duration_s: parsed.durationSeconds,
          p_stops: stopsPayload,
          p_payment_method: parsed.paymentMethod,
          p_payer: parsed.payer,
          p_category: parsed.category,
          p_note: parsed.note ?? null,
          p_options: (parsed.options ?? {}) as Json,
        });

        if (error || !data || typeof data !== 'object') {
          throw new Error(error?.message ?? 'Création de la commande impossible.');
        }

        const result = data as Record<string, unknown>;
        const orderId = String(result.order_id);
        const hydrated = await client.orders.getOrder(orderId);
        if (!hydrated) throw new Error('Commande créée mais introuvable.');
        return {
          ...hydrated,
          deliveryCode: String(result.delivery_code ?? '••••'),
        };
      },

      async cancelOrder(idOrRef, reason) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { error } = await supabase.rpc('cancel_order', {
          p_order_id: row.id,
          p_reason: reason,
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable après annulation.');
        return updated;
      },

      async addTip(idOrRef, tipFcfa) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { error } = await supabase.rpc('add_order_tip', {
          p_order_id: row.id,
          p_tip_fcfa: Math.round(tipFcfa),
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return updated;
      },

      async rateOrder(idOrRef, stars) {
        const row = await resolveOrderRow(idOrRef);
        if (!row || !row.driver_id) throw new Error('Commande ou livreur introuvable.');
        const { data: userRes } = await supabase.auth.getUser();
        if (!userRes.user) throw new Error('Authentification requise.');

        const { error } = await supabase.from('ratings').insert({
          order_id: row.id,
          from_id: userRes.user.id,
          to_id: row.driver_id,
          stars: Math.min(5, Math.max(1, Math.round(stars))),
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return { ...updated, clientRating: stars };
      },

      async transitionOrder(idOrRef, toStatus, _actorRole, meta = {}) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { error } = await supabase.rpc('transition_order', {
          p_order_id: row.id,
          p_to_status: toStatus,
          p_photo_path: meta.hasPhoto ? `${row.id}/${toStatus}.jpg` : null,
          p_note: meta.note ?? null,
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return updated;
      },

      async verifyDelivery(idOrRef, input) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { data, error } = await supabase.rpc('verify_delivery_code', {
          p_order_id: row.id,
          p_code: input.code,
          p_photo_path: input.hasPhoto ? `${row.id}/delivery.jpg` : '',
          p_cod_confirmed: Boolean(input.codConfirmed),
        });
        if (error) throw new Error(error.message);
        const result = data as { ok?: boolean; error?: string } | null;
        if (!result?.ok) {
          throw new Error(result?.error ?? 'Code de remise incorrect.');
        }
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return updated;
      },

      async simulateDriverMatch() {
        throw new Error('La simulation de livreur est désactivée en mode production Supabase.');
      },

      async reassignDriver(idOrRef, reason) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { error } = await supabase.rpc('reassign_driver', {
          p_order_id: row.id,
          p_reason: reason ?? 'Changement de livreur demandé par le client',
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return updated;
      },

      async listMessages(idOrRef) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) return [];
        const { data, error } = await supabase
          .from('order_messages')
          .select('*')
          .eq('order_id', row.id)
          .order('created_at', { ascending: true });
        if (error) throw new Error(error.message);
        return (data ?? []).map((m): OrderMessageRecord => ({
          id: m.id,
          orderId: m.order_id,
          senderRole: m.sender_role,
          senderName: m.sender_name,
          text: m.body,
          createdAt: m.created_at,
        }));
      },

      async sendMessage(idOrRef, input: { senderRole: UserRole; senderName: string; text: string }) {
        const row = await resolveOrderRow(idOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { data: userRes } = await supabase.auth.getUser();
        if (!userRes.user) throw new Error('Authentification requise.');

        const { data, error } = await supabase
          .from('order_messages')
          .insert({
            order_id: row.id,
            sender_id: userRes.user.id,
            sender_role: input.senderRole,
            sender_name: input.senderName.trim() || 'Client FastLivrô',
            body: input.text.trim(),
          })
          .select('*')
          .single();

        if (error || !data) throw new Error(error?.message ?? 'Envoi du message impossible.');
        return {
          id: data.id,
          orderId: data.order_id,
          senderRole: data.sender_role,
          senderName: data.sender_name,
          text: data.body,
          createdAt: data.created_at,
        };
      },

      async listSavedAddresses(ownerId) {
        const { data, error } = await supabase
          .from('saved_addresses')
          .select('*')
          .eq('owner_id', ownerId)
          .order('created_at', { ascending: false });
        if (error) throw new Error(error.message);
        return (data ?? []).map((a): SavedAddressRecord => ({
          id: a.id,
          ownerId: a.owner_id,
          label: a.label,
          commune: a.commune,
          landmarkText: a.landmark_text,
          contactName: a.contact_name,
          contactPhone: a.contact_phone,
          point: parseGeographyPoint(a.point),
        }));
      },

      async addSavedAddress(input: CreateSavedAddressInput) {
        const normalizedPhone = normalizeCiPhone(input.contactPhone);
        const { data, error } = await supabase
          .from('saved_addresses')
          .insert({
            owner_id: input.ownerId,
            label: input.label,
            commune: input.commune,
            landmark_text: input.landmarkText,
            contact_name: input.contactName,
            contact_phone: normalizedPhone,
            point: toWktPoint(input.point),
          })
          .select('*')
          .single();
        if (error || !data) throw new Error(error?.message ?? 'Enregistrement impossible.');
        return {
          id: data.id,
          ownerId: data.owner_id,
          label: data.label,
          commune: data.commune,
          landmarkText: data.landmark_text,
          contactName: data.contact_name,
          contactPhone: data.contact_phone,
          point: input.point,
        };
      },

      async deleteSavedAddress(addressId) {
        const { error } = await supabase.from('saved_addresses').delete().eq('id', addressId);
        if (error) throw new Error(error.message);
      },

      async createReport(rawInput: CreateReportInput) {
        const parsed = reportInputSchema.parse(rawInput);
        const orderRow = await resolveOrderRow(parsed.orderId);
        if (!orderRow) throw new Error('Commande introuvable pour ce signalement.');

        const { data, error } = await supabase
          .from('reports')
          .insert({
            order_id: orderRow.id,
            reporter_id: parsed.reporterId,
            category: parsed.category,
            description: parsed.description,
          })
          .select('*')
          .single();

        if (error || !data) throw new Error(error?.message ?? 'Signalement impossible.');
        return {
          id: data.id,
          orderId: data.order_id,
          orderRef: orderRow.public_ref,
          reporterId: data.reporter_id,
          reporterName: 'Client FastLivrô',
          category: data.category,
          description: data.description,
          status: data.status,
          resolution: data.resolution ?? undefined,
          refundFcfa: Number(data.refund_fcfa),
          createdAt: data.created_at,
        };
      },
    },

    drivers: {
      async listDrivers(filters = {}) {
        let query = supabase.from('drivers').select('*').order('created_at', { ascending: false });
        if (filters.status) query = query.eq('status', filters.status);
        if (filters.commune) query = query.eq('commune', filters.commune);
        const { data, error } = await query;
        if (error) throw new Error(error.message);

        const rows = data ?? [];
        const ids = rows.map((r) => r.id);
        const { data: profiles } = ids.length
          ? await supabase.from('profiles').select('id, full_name, phone').in('id', ids)
          : { data: [] };
        const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

        return rows.map((d): DriverRecord => {
          const p = profileMap.get(d.id);
          return {
            id: d.id,
            fullName: p?.full_name ?? 'Livreur FastLivrô',
            phone: p?.phone ?? d.momo_number,
            status: d.status,
            vehicleType: d.vehicle_type,
            vehicleBrand: d.vehicle_brand,
            plate: d.plate,
            commune: d.commune,
            momoNumber: d.momo_number,
            momoOperator: (d.momo_operator as DriverRecord['momoOperator']) ?? 'Wave',
            emergencyName: d.emergency_name,
            emergencyPhone: d.emergency_phone,
            isOnline: d.is_online,
            location: parseGeographyPoint(d.location),
            ratingAvg: Number(d.rating_avg),
            acceptanceRate: d.acceptance_rate,
            deliveriesCount: d.deliveries_count,
            walletBalanceFcfa: 0,
            codDebtFcfa: 0,
            codLimitFcfa: Number(d.cod_limit_fcfa),
            depositFcfa: Number(d.deposit_fcfa),
            documents: Array.isArray(d.documents) ? (d.documents as string[]) : [],
            rejectionReason: d.rejection_reason ?? undefined,
            createdAt: d.created_at,
          };
        });
      },

      async getDriver(driverId) {
        const list = await client.drivers.listDrivers();
        return list.find((d) => d.id === driverId) ?? null;
      },

      async setOnline(driverId, isOnline) {
        const { error } = await supabase.rpc('set_online', { p_online: isOnline });
        if (error) throw new Error(error.message);
        const updated = await client.drivers.getDriver(driverId);
        if (!updated) throw new Error('Dossier livreur introuvable.');
        return updated;
      },

      async updateLocation(_driverId, point, heading) {
        const { error } = await supabase.rpc('update_location', {
          p_lat: point.lat,
          p_lng: point.lng,
          p_heading: heading ?? null,
        });
        if (error) throw new Error(error.message);
      },

      async listPendingOffers(driverId) {
        const { data, error } = await supabase
          .from('offers')
          .select('*')
          .eq('driver_id', driverId)
          .eq('state', 'pending')
          .gt('expires_at', new Date().toISOString())
          .order('sent_at', { ascending: false });
        if (error) throw new Error(error.message);

        const rows = data ?? [];
        const orders = await Promise.all(rows.map((r) => client.orders.getOrder(r.order_id)));
        const offers: OfferRecord[] = [];
        for (let i = 0; i < rows.length; i += 1) {
          const row = rows[i]!;
          const order = orders[i];
          if (!order) continue;
          offers.push({
            id: row.id,
            orderId: row.order_id,
            driverId: row.driver_id,
            wave: row.wave,
            state: row.state,
            pickupDistanceMeters: row.pickup_distance_m,
            sentAt: row.sent_at,
            expiresAt: row.expires_at,
            order,
          });
        }
        return offers;
      },

      async respondOffer(offerId, decision) {
        if (decision === 'accept') {
          const { data, error } = await supabase.rpc('accept_offer', { p_offer_id: offerId });
          if (error || !data) throw new Error(error?.message ?? 'Offre indisponible.');
          const order = await client.orders.getOrder(data.id);
          if (!order) throw new Error('Commande introuvable.');
          return {
            id: offerId,
            orderId: order.id,
            driverId: order.driverId ?? '',
            wave: 1,
            state: 'accepted',
            pickupDistanceMeters: 0,
            sentAt: new Date().toISOString(),
            expiresAt: new Date().toISOString(),
            order,
          };
        }

        const { data, error } = await supabase.rpc('refuse_offer', { p_offer_id: offerId });
        if (error || !data) throw new Error(error?.message ?? 'Refus impossible.');
        const order = await client.orders.getOrder(data.order_id);
        if (!order) throw new Error('Commande introuvable.');
        return {
          id: offerId,
          orderId: data.order_id,
          driverId: data.driver_id,
          wave: data.wave,
          state: 'refused',
          pickupDistanceMeters: data.pickup_distance_m,
          sentAt: data.sent_at,
          expiresAt: data.expires_at,
          order,
        };
      },

      async submitOnboarding(input: DriverOnboardingInput) {
        const { data: userRes } = await supabase.auth.getUser();
        if (!userRes.user) throw new Error('Connectez-vous par SMS avant de soumettre votre dossier.');
        const momoNumber = normalizeCiPhone(input.momoNumber);
        const emergencyPhone = normalizeCiPhone(input.emergencyPhone);

        const { error } = await supabase.from('drivers').upsert({
          id: userRes.user.id,
          status: 'en_attente',
          vehicle_type: input.vehicleType,
          vehicle_brand: input.vehicleBrand,
          plate: input.plate,
          commune: input.commune,
          momo_number: momoNumber,
          momo_operator: input.momoOperator,
          emergency_name: input.emergencyName,
          emergency_phone: emergencyPhone,
          is_online: false,
        });
        if (error) throw new Error(error.message);
        const created = await client.drivers.getDriver(userRes.user.id);
        if (!created) throw new Error('Dossier créé mais introuvable.');
        return created;
      },
    },

    wallet: {
      async getWallet(ownerId): Promise<WalletSummary> {
        const { data: wallets, error } = await supabase
          .from('wallets')
          .select('*')
          .eq('owner_id', ownerId);
        if (error) throw new Error(error.message);

        const walletRows = wallets ?? [];
        const mainWallet =
          walletRows.find((w) => w.kind === 'client_main' || w.kind === 'driver_main') ?? null;
        const codDebtWallet = walletRows.find((w) => w.kind === 'driver_cod_debt') ?? null;
        const sellerPayableWallet = walletRows.find((w) => w.kind === 'seller_payable') ?? null;

        const walletIds = walletRows.map((w) => w.id);
        const movements: WalletMovementRecord[] = [];
        if (walletIds.length > 0) {
          const { data: lines } = await supabase
            .from('transaction_lines')
            .select('id, amount_fcfa, created_at, transaction_id')
            .in('wallet_id', walletIds)
            .order('created_at', { ascending: false })
            .limit(30);

          const txnIds = Array.from(new Set((lines ?? []).map((l) => l.transaction_id)));
          const { data: txns } = txnIds.length
            ? await supabase.from('transactions').select('id, memo, kind').in('id', txnIds)
            : { data: [] };
          const txnMap = new Map((txns ?? []).map((t) => [t.id, t]));

          for (const line of lines ?? []) {
            const txn = txnMap.get(line.transaction_id);
            movements.push({
              id: line.id,
              ownerId,
              label: txn?.memo ?? txn?.kind ?? 'Mouvement portefeuille',
              amountFcfa: Number(line.amount_fcfa),
              createdAt: line.created_at,
            });
          }
        }

        return {
          ownerId,
          balanceFcfa: Number(mainWallet?.balance_fcfa ?? 0),
          codDebtFcfa: Math.abs(Number(codDebtWallet?.balance_fcfa ?? 0)),
          codLimitFcfa: 50000,
          codPendingPayoutFcfa: Number(sellerPayableWallet?.balance_fcfa ?? 0),
          movements,
        };
      },

      async topUpWallet(_ownerId, amountFcfa, providerLabel) {
        const { error } = await supabase.functions.invoke('payments-init', {
          body: { amountFcfa, providerLabel, purpose: 'wallet_topup' },
        });
        if (error) {
          throw new Error(error.message || 'Initialisation du paiement Mobile Money impossible.');
        }
        return client.wallet.getWallet(_ownerId);
      },

      async requestPayout(ownerId, amountFcfa) {
        const { error } = await supabase.functions.invoke('payout-request', {
          body: { amountFcfa },
        });
        if (error) throw new Error(error.message);
        return client.wallet.getWallet(ownerId);
      },

      async settleCodDebt(driverId, amountFcfa) {
        const { error } = await supabase.functions.invoke('payments-init', {
          body: { amountFcfa, purpose: 'cod_settlement' },
        });
        if (error) throw new Error(error.message);
        return client.wallet.getWallet(driverId);
      },
    },

    admin: {
      async listClients(query) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'client')
          .order('created_at', { ascending: false });
        if (error) throw new Error(error.message);
        const list = (data ?? []).map(mapProfile);
        const q = query?.trim().toLowerCase();
        if (!q) return list;
        return list.filter((p) =>
          `${p.fullName} ${p.phone} ${p.shopName ?? ''} ${p.commune}`.toLowerCase().includes(q),
        );
      },

      async getClient(clientId) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', clientId)
          .maybeSingle();
        if (error) throw new Error(error.message);
        return data ? mapProfile(data) : null;
      },

      async validateDriver(driverId) {
        const { error } = await supabase.functions.invoke('admin-action', {
          body: { action: 'validate_driver', driverId },
        });
        if (error) throw new Error(error.message);
        const updated = await client.drivers.getDriver(driverId);
        if (!updated) throw new Error('Livreur introuvable.');
        return updated;
      },

      async rejectDriver(driverId, reason) {
        const { error } = await supabase.functions.invoke('admin-action', {
          body: { action: 'reject_driver', driverId, reason },
        });
        if (error) throw new Error(error.message);
        const updated = await client.drivers.getDriver(driverId);
        if (!updated) throw new Error('Livreur introuvable.');
        return updated;
      },

      async suspendDriver(driverId, reason) {
        const { error } = await supabase.functions.invoke('admin-action', {
          body: { action: 'suspend_driver', driverId, reason },
        });
        if (error) throw new Error(error.message);
        const updated = await client.drivers.getDriver(driverId);
        if (!updated) throw new Error('Livreur introuvable.');
        return updated;
      },

      async assignDriver(orderIdOrRef, driverId) {
        const row = await resolveOrderRow(orderIdOrRef);
        if (!row) throw new Error('Commande introuvable.');
        const { error } = await supabase.functions.invoke('admin-action', {
          body: { action: 'assign_driver', orderId: row.id, driverId },
        });
        if (error) throw new Error(error.message);
        const updated = await client.orders.getOrder(row.id);
        if (!updated) throw new Error('Commande introuvable.');
        return updated;
      },

      async listReports() {
        const { data, error } = await supabase
          .from('reports')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw new Error(error.message);
        return (data ?? []).map((r): ReportRecord => ({
          id: r.id,
          orderId: r.order_id,
          orderRef: r.order_id,
          reporterId: r.reporter_id,
          reporterName: 'Utilisateur FastLivrô',
          category: r.category,
          description: r.description,
          status: r.status,
          resolution: r.resolution ?? undefined,
          refundFcfa: Number(r.refund_fcfa),
          createdAt: r.created_at,
        }));
      },

      async getReport(reportId) {
        const reports = await client.admin.listReports();
        return reports.find((r) => r.id === reportId) ?? null;
      },

      async resolveReport(reportId, resolution, refundFcfa) {
        const { error } = await supabase.functions.invoke('admin-action', {
          body: { action: 'resolve_report', reportId, resolution, refundFcfa },
        });
        if (error) throw new Error(error.message);
        const updated = await client.admin.getReport(reportId);
        if (!updated) throw new Error('Signalement introuvable.');
        return updated;
      },

      async listNotifications() {
        const { data, error } = await supabase
          .from('admin_notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(30);
        if (error) {
          // Si la migration 0020 n'est pas encore appliquée, dégradation propre
          return [];
        }
        return (data ?? []).map(
          (row): AdminNotificationRecord => ({
            id: row.id,
            kind: row.kind,
            title: row.title,
            body: row.body,
            actorPhone: row.actor_phone ?? undefined,
            actorName: row.actor_name ?? undefined,
            targetHref: row.target_href,
            readAt: row.read_at ?? undefined,
            createdAt: row.created_at,
          }),
        );
      },

      async markNotificationRead(notificationId) {
        await supabase
          .from('admin_notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('id', notificationId);
      },

      async markAllNotificationsRead() {
        await supabase
          .from('admin_notifications')
          .update({ read_at: new Date().toISOString() })
          .is('read_at', null);
      },
    },
  };

  return client;
}
