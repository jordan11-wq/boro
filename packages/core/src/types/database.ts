/**
 * Types TypeScript stricts du schéma Supabase FastLivrô (migrations 0001 à 0016).
 * Format aligné sur `supabase gen types typescript --local` et vérifié par `test/parity.test.ts`.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      admin_notifications: {
        Row: {
          id: string;
          kind: 'new_signup' | 'new_driver' | 'urgent_order' | 'new_report';
          title: string;
          body: string;
          actor_phone: string | null;
          actor_name: string | null;
          target_href: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          kind: 'new_signup' | 'new_driver' | 'urgent_order' | 'new_report';
          title: string;
          body: string;
          actor_phone?: string | null;
          actor_name?: string | null;
          target_href?: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          read_at?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          phone: string;
          full_name: string;
          role: Database['public']['Enums']['user_role'];
          staff_permission: Database['public']['Enums']['staff_permission'] | null;
          account_type: Database['public']['Enums']['account_type'];
          shop_name: string | null;
          commune: string;
          default_pickup_stop: Json | null;
          rating_avg: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          phone: string;
          full_name?: string;
          role?: Database['public']['Enums']['user_role'];
          staff_permission?: Database['public']['Enums']['staff_permission'] | null;
          account_type?: Database['public']['Enums']['account_type'];
          shop_name?: string | null;
          commune?: string;
          default_pickup_stop?: Json | null;
          rating_avg?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          phone?: string;
          full_name?: string;
          role?: Database['public']['Enums']['user_role'];
          staff_permission?: Database['public']['Enums']['staff_permission'] | null;
          account_type?: Database['public']['Enums']['account_type'];
          shop_name?: string | null;
          commune?: string;
          default_pickup_stop?: Json | null;
          rating_avg?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      drivers: {
        Row: {
          id: string;
          status: Database['public']['Enums']['driver_status'];
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          vehicle_brand: string;
          plate: string;
          commune: string;
          momo_number: string;
          momo_operator: string;
          emergency_name: string;
          emergency_phone: string;
          documents: Json;
          is_online: boolean;
          location: unknown;
          heading: number | null;
          last_seen_at: string | null;
          fcm_token: string | null;
          rating_avg: number;
          acceptance_rate: number;
          deliveries_count: number;
          deposit_fcfa: number;
          cod_limit_fcfa: number;
          rejection_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          status?: Database['public']['Enums']['driver_status'];
          vehicle_type?: Database['public']['Enums']['vehicle_type'];
          vehicle_brand?: string;
          plate?: string;
          commune?: string;
          momo_number: string;
          momo_operator?: string;
          emergency_name?: string;
          emergency_phone: string;
          documents?: Json;
          is_online?: boolean;
          location?: unknown;
          heading?: number | null;
          last_seen_at?: string | null;
          fcm_token?: string | null;
          rating_avg?: number;
          acceptance_rate?: number;
          deliveries_count?: number;
          deposit_fcfa?: number;
          cod_limit_fcfa?: number;
          rejection_reason?: string | null;
        };
        Update: {
          status?: Database['public']['Enums']['driver_status'];
          vehicle_type?: Database['public']['Enums']['vehicle_type'];
          vehicle_brand?: string;
          plate?: string;
          commune?: string;
          momo_number?: string;
          momo_operator?: string;
          emergency_name?: string;
          emergency_phone?: string;
          documents?: Json;
          is_online?: boolean;
          location?: unknown;
          heading?: number | null;
          last_seen_at?: string | null;
          fcm_token?: string | null;
          rating_avg?: number;
          acceptance_rate?: number;
          deliveries_count?: number;
          deposit_fcfa?: number;
          cod_limit_fcfa?: number;
          rejection_reason?: string | null;
        };
        Relationships: [];
      };
      vehicle_types: {
        Row: {
          code: string;
          name: string;
          icon: string;
          description: string;
          length_cm: number;
          width_cm: number;
          height_cm: number;
          max_weight_kg: number;
          base_price_fcfa: number;
          included_km: number;
          price_per_km_fcfa: number;
          min_price_fcfa: number;
          is_heavy: boolean;
          waiting_fee_per_5min_fcfa: number;
          cancel_fee_fcfa: number;
          active: boolean;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          code: string;
          name: string;
          icon?: string;
          description?: string;
          length_cm?: number;
          width_cm?: number;
          height_cm?: number;
          max_weight_kg?: number;
          base_price_fcfa: number;
          included_km?: number;
          price_per_km_fcfa: number;
          min_price_fcfa: number;
          is_heavy?: boolean;
          waiting_fee_per_5min_fcfa?: number;
          cancel_fee_fcfa?: number;
          active?: boolean;
          sort_order?: number;
        };
        Update: {
          name?: string;
          icon?: string;
          description?: string;
          length_cm?: number;
          width_cm?: number;
          height_cm?: number;
          max_weight_kg?: number;
          base_price_fcfa?: number;
          included_km?: number;
          price_per_km_fcfa?: number;
          min_price_fcfa?: number;
          is_heavy?: boolean;
          waiting_fee_per_5min_fcfa?: number;
          cancel_fee_fcfa?: number;
          active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      pricing_settings: {
        Row: {
          key: string;
          value: Json;
          description: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          description?: string;
        };
        Update: {
          value?: Json;
          description?: string;
        };
        Relationships: [];
      };
      surcharges: {
        Row: {
          code: string;
          label: string;
          recipient: 'driver_commissionable' | 'driver_100pct' | 'platform_100pct';
          amount_fcfa: number;
          percent_rate: number;
          threshold_fcfa: number;
          heavy_only: boolean;
          options_json: Json;
          active: boolean;
          updated_at: string;
        };
        Insert: {
          code: string;
          label: string;
          recipient: 'driver_commissionable' | 'driver_100pct' | 'platform_100pct';
          amount_fcfa?: number;
          percent_rate?: number;
          threshold_fcfa?: number;
          heavy_only?: boolean;
          options_json?: Json;
          active?: boolean;
        };
        Update: {
          label?: string;
          recipient?: 'driver_commissionable' | 'driver_100pct' | 'platform_100pct';
          amount_fcfa?: number;
          percent_rate?: number;
          threshold_fcfa?: number;
          heavy_only?: boolean;
          options_json?: Json;
          active?: boolean;
        };
        Relationships: [];
      };
      commission_rules: {
        Row: {
          vehicle_code: string;
          commission_type: 'percent' | 'fixed';
          value: number;
          active: boolean;
          updated_at: string;
        };
        Insert: {
          vehicle_code: string;
          commission_type?: 'percent' | 'fixed';
          value: number;
          active?: boolean;
        };
        Update: {
          commission_type?: 'percent' | 'fixed';
          value?: number;
          active?: boolean;
        };
        Relationships: [];
      };
      commission_promotions: {
        Row: {
          id: string;
          name: string;
          vehicle_code: string | null;
          commission_type: 'percent' | 'fixed';
          value: number;
          starts_at: string;
          ends_at: string;
          first_n_orders: number | null;
          active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          name: string;
          vehicle_code?: string | null;
          commission_type?: 'percent' | 'fixed';
          value: number;
          starts_at: string;
          ends_at: string;
          first_n_orders?: number | null;
          active?: boolean;
          created_by?: string | null;
        };
        Update: {
          name?: string;
          vehicle_code?: string | null;
          commission_type?: 'percent' | 'fixed';
          value?: number;
          starts_at?: string;
          ends_at?: string;
          first_n_orders?: number | null;
          active?: boolean;
        };
        Relationships: [];
      };
      driver_wallets: {
        Row: {
          driver_id: string;
          balance_fcfa: number;
          cod_debt_fcfa: number;
          blocked_for_dispatch: boolean;
          updated_at: string;
        };
        Insert: {
          driver_id: string;
          balance_fcfa?: number;
          cod_debt_fcfa?: number;
          blocked_for_dispatch?: boolean;
        };
        Update: {
          balance_fcfa?: number;
          cod_debt_fcfa?: number;
          blocked_for_dispatch?: boolean;
        };
        Relationships: [];
      };
      wallet_transactions: {
        Row: {
          id: string;
          driver_id: string;
          order_id: string | null;
          kind: string;
          amount_fcfa: number;
          balance_after_fcfa: number;
          idempotency_key: string;
          memo: string | null;
          created_at: string;
        };
        Insert: {
          driver_id: string;
          order_id?: string | null;
          kind: string;
          amount_fcfa: number;
          balance_after_fcfa: number;
          idempotency_key: string;
          memo?: string | null;
        };
        Update: {
          memo?: string | null;
        };
        Relationships: [];
      };
      cod_collections: {
        Row: {
          id: string;
          order_id: string;
          driver_id: string | null;
          seller_id: string;
          collected_amount_fcfa: number;
          cod_fee_fcfa: number;
          seller_net_fcfa: number;
          status: 'en_attente' | 'encaisse' | 'reverse_vendeur' | 'annule';
          due_payout_at: string | null;
          paid_out_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          order_id: string;
          driver_id?: string | null;
          seller_id: string;
          collected_amount_fcfa: number;
          cod_fee_fcfa: number;
          seller_net_fcfa: number;
          status?: 'en_attente' | 'encaisse' | 'reverse_vendeur' | 'annule';
          due_payout_at?: string | null;
          paid_out_at?: string | null;
        };
        Update: {
          status?: 'en_attente' | 'encaisse' | 'reverse_vendeur' | 'annule';
          paid_out_at?: string | null;
        };
        Relationships: [];
      };
      pricing_change_log: {
        Row: {
          id: string;
          table_name: string;
          record_key: string;
          action: 'INSERT' | 'UPDATE' | 'DELETE';
          changed_by: string | null;
          old_data: Json | null;
          new_data: Json | null;
          created_at: string;
        };
        Insert: {
          table_name: string;
          record_key: string;
          action: 'INSERT' | 'UPDATE' | 'DELETE';
          changed_by?: string | null;
          old_data?: Json | null;
          new_data?: Json | null;
        };
        Update: never;
        Relationships: [];
      };
      pricing: {
        Row: {
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          base_fcfa: number;
          included_km: number;
          per_km_fcfa: number;
          rounding_step_fcfa: number;
          extra_stop_fcfa: number;
          commission_pct: number;
          night_multiplier: number;
          night_start_hour: number;
          night_end_hour: number;
          cod_fee_fcfa: number;
          active: boolean;
          updated_at: string;
        };
        Insert: {
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          base_fcfa: number;
          included_km?: number;
          per_km_fcfa: number;
          rounding_step_fcfa?: number;
          extra_stop_fcfa?: number;
          commission_pct?: number;
          night_multiplier?: number;
          night_start_hour?: number;
          night_end_hour?: number;
          cod_fee_fcfa?: number;
          active?: boolean;
        };
        Update: {
          base_fcfa?: number;
          included_km?: number;
          per_km_fcfa?: number;
          rounding_step_fcfa?: number;
          extra_stop_fcfa?: number;
          commission_pct?: number;
          night_multiplier?: number;
          night_start_hour?: number;
          night_end_hour?: number;
          cod_fee_fcfa?: number;
          active?: boolean;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
        };
        Update: {
          value?: Json;
        };
        Relationships: [];
      };
      order_transitions: {
        Row: {
          from_status: Database['public']['Enums']['order_status'];
          to_status: Database['public']['Enums']['order_status'];
        };
        Insert: {
          from_status: Database['public']['Enums']['order_status'];
          to_status: Database['public']['Enums']['order_status'];
        };
        Update: {
          from_status?: Database['public']['Enums']['order_status'];
          to_status?: Database['public']['Enums']['order_status'];
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          public_ref: string;
          client_id: string;
          driver_id: string | null;
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          vehicle_code?: string | null;
          status: Database['public']['Enums']['order_status'];
          distance_m: number;
          duration_s: number;
          price_fcfa: number;
          price_breakdown?: Json | null;
          options: Json;
          options_fcfa: number;
          commission_fcfa: number;
          driver_earning_fcfa: number;
          tip_fcfa: number;
          priority_fee_fcfa?: number;
          cod_amount_fcfa: number;
          cod_fee_fcfa: number;
          service_fee_fcfa?: number;
          platform_revenue_fcfa?: number;
          waiting_minutes?: number;
          added_stops_count?: number;
          payment_method: Database['public']['Enums']['payment_method'];
          payer: Database['public']['Enums']['payer'];
          paid_at: string | null;
          category: string;
          note: string | null;
          delivery_code_hash: string;
          delivery_code_attempts: number;
          tracking_token: string;
          needs_manual: boolean;
          cancel_fee_fcfa: number;
          cancel_reason: string | null;
          scheduled_at: string | null;
          created_at: string;
          accepted_at: string | null;
          picked_up_at: string | null;
          delivered_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          public_ref?: string;
          client_id: string;
          driver_id?: string | null;
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          status?: Database['public']['Enums']['order_status'];
          distance_m: number;
          duration_s?: number;
          price_fcfa: number;
          options?: Json;
          options_fcfa?: number;
          commission_fcfa?: number;
          driver_earning_fcfa?: number;
          tip_fcfa?: number;
          cod_amount_fcfa?: number;
          cod_fee_fcfa?: number;
          payment_method?: Database['public']['Enums']['payment_method'];
          payer?: Database['public']['Enums']['payer'];
          category?: string;
          note?: string | null;
          delivery_code_hash: string;
          scheduled_at?: string | null;
        };
        Update: {
          driver_id?: string | null;
          status?: Database['public']['Enums']['order_status'];
          tip_fcfa?: number;
          needs_manual?: boolean;
          cancel_fee_fcfa?: number;
          cancel_reason?: string | null;
        };
        Relationships: [];
      };
      order_stops: {
        Row: {
          id: string;
          order_id: string;
          seq: number;
          kind: Database['public']['Enums']['stop_kind'];
          commune: string;
          point: unknown;
          landmark_text: string;
          address_text: string | null;
          contact_name: string;
          contact_phone: string;
        };
        Insert: {
          order_id: string;
          seq: number;
          kind: Database['public']['Enums']['stop_kind'];
          commune: string;
          point: unknown;
          landmark_text: string;
          address_text?: string | null;
          contact_name: string;
          contact_phone: string;
        };
        Update: {
          commune?: string;
          landmark_text?: string;
          address_text?: string | null;
          contact_name?: string;
          contact_phone?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          id: string;
          order_id: string;
          status: Database['public']['Enums']['order_status'];
          actor_id: string | null;
          actor_role: Database['public']['Enums']['user_role'];
          point: unknown;
          photo_path: string | null;
          note: string | null;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          order_id: string;
          status: Database['public']['Enums']['order_status'];
          actor_id?: string | null;
          actor_role: Database['public']['Enums']['user_role'];
          point?: unknown;
          photo_path?: string | null;
          note?: string | null;
          client_event_id?: string | null;
        };
        Update: {
          note?: string | null;
        };
        Relationships: [];
      };
      order_messages: {
        Row: {
          id: string;
          order_id: string;
          sender_id: string | null;
          sender_role: 'client' | 'livreur' | 'admin' | 'system';
          sender_name: string;
          body: string;
          created_at: string;
        };
        Insert: {
          order_id: string;
          sender_id?: string | null;
          sender_role: 'client' | 'livreur' | 'admin' | 'system';
          sender_name: string;
          body: string;
        };
        Update: {
          body?: string;
        };
        Relationships: [];
      };
      offers: {
        Row: {
          id: string;
          order_id: string;
          driver_id: string;
          wave: number;
          pickup_distance_m: number;
          sent_at: string;
          expires_at: string;
          state: Database['public']['Enums']['offer_state'];
          responded_at: string | null;
        };
        Insert: {
          order_id: string;
          driver_id: string;
          wave?: number;
          pickup_distance_m?: number;
          expires_at: string;
          state?: Database['public']['Enums']['offer_state'];
        };
        Update: {
          state?: Database['public']['Enums']['offer_state'];
          responded_at?: string | null;
        };
        Relationships: [];
      };
      order_tracking: {
        Row: {
          order_id: string;
          driver_id: string;
          point: unknown;
          heading: number | null;
          updated_at: string;
        };
        Insert: {
          order_id: string;
          driver_id: string;
          point: unknown;
          heading?: number | null;
        };
        Update: {
          point?: unknown;
          heading?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      location_pings: {
        Row: {
          id: number;
          driver_id: string;
          order_id: string | null;
          point: unknown;
          heading: number | null;
          recorded_at: string;
        };
        Insert: {
          driver_id: string;
          order_id?: string | null;
          point: unknown;
          heading?: number | null;
        };
        Update: {
          heading?: number | null;
        };
        Relationships: [];
      };
      wallets: {
        Row: {
          id: string;
          owner_id: string | null;
          kind: Database['public']['Enums']['wallet_kind'];
          balance_fcfa: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          owner_id?: string | null;
          kind: Database['public']['Enums']['wallet_kind'];
          balance_fcfa?: number;
        };
        Update: {
          balance_fcfa?: number;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          kind: Database['public']['Enums']['txn_kind'];
          order_id: string | null;
          idempotency_key: string;
          created_by: string | null;
          memo: string | null;
          created_at: string;
        };
        Insert: {
          kind: Database['public']['Enums']['txn_kind'];
          order_id?: string | null;
          idempotency_key: string;
          created_by?: string | null;
          memo?: string | null;
        };
        Update: {
          memo?: string | null;
        };
        Relationships: [];
      };
      transaction_lines: {
        Row: {
          id: string;
          transaction_id: string;
          wallet_id: string;
          amount_fcfa: number;
          created_at: string;
        };
        Insert: {
          transaction_id: string;
          wallet_id: string;
          amount_fcfa: number;
        };
        Update: {
          amount_fcfa?: number;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          order_id: string | null;
          provider: string;
          provider_ref: string;
          payment_method: Database['public']['Enums']['payment_method'];
          amount_fcfa: number;
          status: Database['public']['Enums']['payment_status'];
          raw: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          order_id?: string | null;
          provider?: string;
          provider_ref: string;
          payment_method: Database['public']['Enums']['payment_method'];
          amount_fcfa: number;
          status?: Database['public']['Enums']['payment_status'];
          raw?: Json;
        };
        Update: {
          status?: Database['public']['Enums']['payment_status'];
          raw?: Json;
        };
        Relationships: [];
      };
      payouts: {
        Row: {
          id: string;
          beneficiary_id: string;
          beneficiary_kind: 'driver' | 'seller';
          amount_fcfa: number;
          momo_number: string;
          momo_operator: string;
          status: Database['public']['Enums']['payout_status'];
          provider_ref: string | null;
          processed_by: string | null;
          failure_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          beneficiary_id: string;
          beneficiary_kind: 'driver' | 'seller';
          amount_fcfa: number;
          momo_number: string;
          momo_operator?: string;
          status?: Database['public']['Enums']['payout_status'];
        };
        Update: {
          status?: Database['public']['Enums']['payout_status'];
          provider_ref?: string | null;
          processed_by?: string | null;
          failure_reason?: string | null;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          id: string;
          order_id: string;
          from_id: string;
          to_id: string;
          stars: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          order_id: string;
          from_id: string;
          to_id: string;
          stars: number;
          comment?: string | null;
        };
        Update: {
          comment?: string | null;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          order_id: string;
          reporter_id: string;
          category: string;
          description: string;
          photo_path: string | null;
          status: Database['public']['Enums']['report_status'];
          assignee_id: string | null;
          resolution: string | null;
          refund_fcfa: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          order_id: string;
          reporter_id: string;
          category: string;
          description: string;
          photo_path?: string | null;
          status?: Database['public']['Enums']['report_status'];
        };
        Update: {
          status?: Database['public']['Enums']['report_status'];
          assignee_id?: string | null;
          resolution?: string | null;
          refund_fcfa?: number;
        };
        Relationships: [];
      };
      saved_addresses: {
        Row: {
          id: string;
          owner_id: string;
          label: string;
          commune: string;
          point: unknown;
          landmark_text: string;
          contact_name: string;
          contact_phone: string;
          created_at: string;
        };
        Insert: {
          owner_id: string;
          label: string;
          commune: string;
          point: unknown;
          landmark_text: string;
          contact_name: string;
          contact_phone: string;
        };
        Update: {
          label?: string;
          commune?: string;
          landmark_text?: string;
          contact_name?: string;
          contact_phone?: string;
        };
        Relationships: [];
      };
      devices: {
        Row: {
          id: string;
          user_id: string;
          fcm_token: string;
          platform: 'android' | 'ios' | 'web';
          updated_at: string;
        };
        Insert: {
          user_id: string;
          fcm_token: string;
          platform: 'android' | 'ios' | 'web';
        };
        Update: {
          fcm_token?: string;
          platform?: 'android' | 'ios' | 'web';
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          key: string;
          window_start: string;
          hits: number;
        };
        Insert: {
          key: string;
          window_start?: string;
          hits?: number;
        };
        Update: {
          window_start?: string;
          hits?: number;
        };
        Relationships: [];
      };
      route_cache: {
        Row: {
          cache_key: string;
          distance_m: number;
          duration_s: number;
          source: 'google_routes' | 'openrouteservice' | 'haversine';
          expires_at: string;
          created_at: string;
        };
        Insert: {
          cache_key: string;
          distance_m: number;
          duration_s: number;
          source?: 'google_routes' | 'openrouteservice' | 'haversine';
          expires_at: string;
        };
        Update: {
          distance_m?: number;
          duration_s?: number;
          source?: 'google_routes' | 'openrouteservice' | 'haversine';
          expires_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      assigned_driver_public: {
        Row: {
          order_id: string;
          public_ref: string;
          driver_id: string;
          full_name: string;
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          vehicle_brand: string;
          plate: string;
          rating_avg: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      compute_quote: {
        Args: {
          p_vehicle_code: string;
          p_distance_m: number;
          p_options?: Json;
          p_at?: string | null;
          p_driver_id?: string | null;
        };
        Returns: Json;
      };
      finalize_order_price: {
        Args: {
          p_order_id: string;
          p_waiting_minutes?: number;
          p_added_stops?: number;
        };
        Returns: Json;
      };
      cancel_order_v2: {
        Args: {
          p_order_id: string;
          p_reason?: string | null;
        };
        Returns: Json;
      };
      compute_price: {
        Args: {
          p_vehicle: Database['public']['Enums']['vehicle_type'];
          p_distance_m: number;
          p_options?: Json;
          p_at?: string | null;
        };
        Returns: Json;
      };
      create_and_dispatch_order: {
        Args: {
          p_vehicle: Database['public']['Enums']['vehicle_type'];
          p_distance_m: number;
          p_duration_s: number;
          p_stops: Json;
          p_payment_method?: Database['public']['Enums']['payment_method'];
          p_payer?: Database['public']['Enums']['payer'];
          p_category?: string;
          p_note?: string | null;
          p_options?: Json;
          p_scheduled_at?: string | null;
          p_client_id?: string | null;
        };
        Returns: Json;
      };
      create_payout_request: {
        Args: {
          p_amount_fcfa: number;
          p_momo_number?: string | null;
          p_momo_operator?: string | null;
        };
        Returns: Database['public']['Tables']['payouts']['Row'];
      };
      process_payout_admin: {
        Args: {
          p_payout_id: string;
          p_status: Database['public']['Enums']['payout_status'];
          p_provider_ref?: string | null;
          p_failure_reason?: string | null;
        };
        Returns: Database['public']['Tables']['payouts']['Row'];
      };
      settle_cinetpay_payment: {
        Args: {
          p_provider_ref: string;
          p_verified_amount: number;
          p_raw?: Json;
        };
        Returns: Json;
      };
      resolve_report_admin: {
        Args: {
          p_report_id: string;
          p_resolution: string;
          p_refund_fcfa?: number;
        };
        Returns: Database['public']['Tables']['reports']['Row'];
      };
      transition_order: {
        Args: {
          p_order_id: string;
          p_to_status: Database['public']['Enums']['order_status'];
          p_lat?: number | null;
          p_lng?: number | null;
          p_photo_path?: string | null;
          p_note?: string | null;
          p_client_event_id?: string | null;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      cancel_order: {
        Args: {
          p_order_id: string;
          p_reason?: string;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      reassign_driver: {
        Args: {
          p_order_id: string;
          p_reason?: string;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      add_order_tip: {
        Args: {
          p_order_id: string;
          p_tip_fcfa: number;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      verify_delivery_code: {
        Args: {
          p_order_id: string;
          p_code: string;
          p_photo_path: string;
          p_cod_confirmed?: boolean;
        };
        Returns: Json;
      };
      get_assigned_drivers_public: {
        Args: { p_order_ids: string[] };
        Returns: {
          order_id: string;
          public_ref: string;
          driver_id: string;
          full_name: string;
          vehicle_type: Database['public']['Enums']['vehicle_type'];
          vehicle_brand: string;
          plate: string;
          rating_avg: number;
        }[];
      };
      check_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_s: number };
        Returns: boolean;
      };
      get_tracking: {
        Args: { p_token: string };
        Returns: Json | null;
      };
      accept_offer: {
        Args: { p_offer_id: string };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      refuse_offer: {
        Args: { p_offer_id: string };
        Returns: Database['public']['Tables']['offers']['Row'];
      };
      set_online: {
        Args: { p_online: boolean };
        Returns: Database['public']['Tables']['drivers']['Row'];
      };
      update_location: {
        Args: { p_lat: number; p_lng: number; p_heading?: number | null };
        Returns: undefined;
      };
      dispatch_order: {
        Args: { p_order_id: string; p_wave?: number };
        Returns: number;
      };
      dispatch_tick: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      settle_order: {
        Args: { p_order_id: string };
        Returns: undefined;
      };
      is_admin: {
        Args: { required_permission?: Database['public']['Enums']['staff_permission'] | null };
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<string, never>;
        Returns: Database['public']['Enums']['user_role'] | null;
      };
    };
    Enums: {
      order_status:
        | 'en_attente'
        | 'livreur_trouve'
        | 'arrive_ramassage'
        | 'colis_recupere'
        | 'en_route'
        | 'livre'
        | 'annule'
        | 'echec';
      user_role: 'client' | 'livreur' | 'admin';
      staff_permission: 'super_admin' | 'dispatch' | 'support' | 'comptable';
      account_type: 'particulier' | 'professionnel';
      vehicle_type: 'moto' | 'tricycle' | 'voiture' | 'bachee' | 'fourgonnette' | 'camion';
      driver_status: 'en_attente' | 'valide' | 'refuse' | 'suspendu';
      offer_state: 'pending' | 'accepted' | 'refused' | 'expired' | 'cancelled';
      payment_method:
        | 'especes'
        | 'wave'
        | 'orange_money'
        | 'mtn_momo'
        | 'moov_money'
        | 'portefeuille';
      payer: 'expediteur' | 'destinataire';
      stop_kind: 'pickup' | 'dropoff';
      wallet_kind:
        | 'driver_main'
        | 'driver_cod_debt'
        | 'client_main'
        | 'platform_revenue'
        | 'platform_cash'
        | 'seller_payable';
      txn_kind:
        | 'course_prepayee'
        | 'commission_especes'
        | 'encaissement'
        | 'reversement_encaissement'
        | 'reversement_vendeur'
        | 'retrait'
        | 'recharge'
        | 'frais_annulation'
        | 'pourboire'
        | 'remboursement'
        | 'ajustement';
      payment_status: 'pending' | 'succeeded' | 'failed' | 'cancelled';
      payout_status: 'demande' | 'envoye' | 'echoue';
      report_status: 'ouvert' | 'en_cours' | 'resolu';
    };
    CompositeTypes: Record<string, never>;
  };
}
