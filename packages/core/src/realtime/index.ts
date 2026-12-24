import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../types/database';

export type RealtimeUnsubscribe = () => void;

/**
 * Abonnement Supabase Realtime sur les commandes, positions GPS en direct et messages chat.
 * Permet une synchronisation instantanée dès qu'un livreur accepte, avance ou envoie un message.
 */
export function subscribeToOrderRealtime(
  supabase: SupabaseClient<Database>,
  orderId: string,
  onEvent: () => void,
): RealtimeUnsubscribe {
  const channel: RealtimeChannel = supabase
    .channel(`boro-order-${orderId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
      () => onEvent(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'order_tracking', filter: `order_id=eq.${orderId}` },
      () => onEvent(),
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `order_id=eq.${orderId}` },
      () => onEvent(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Abonnement global côté client (toutes ses commandes, son suivi GPS et ses messages chat).
 */
export function subscribeToClientRealtime(
  supabase: SupabaseClient<Database>,
  onChange: () => void,
): RealtimeUnsubscribe {
  const channel: RealtimeChannel = supabase
    .channel('boro-client-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => onChange())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'order_tracking' }, () =>
      onChange(),
    )
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages' }, () =>
      onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Abonnement côté livreur pour recevoir les nouvelles propositions de courses en temps réel.
 */
export function subscribeToDriverOffersRealtime(
  supabase: SupabaseClient<Database>,
  driverId: string,
  onOfferChange: () => void,
): RealtimeUnsubscribe {
  const channel: RealtimeChannel = supabase
    .channel(`boro-driver-offers-${driverId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'offers', filter: `driver_id=eq.${driverId}` },
      () => onOfferChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Abonnement temps réel Back-office Admin : nouvelles inscriptions (+225), dossiers livreurs,
 * alertes admin_notifications, commandes et signalements.
 */
export function subscribeToAdminRealtime(
  supabase: SupabaseClient<Database>,
  onChange: () => void,
): RealtimeUnsubscribe {
  const channel: RealtimeChannel = supabase
    .channel('boro-admin-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_notifications' }, () =>
      onChange(),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => onChange())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, () => onChange())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => onChange())
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
