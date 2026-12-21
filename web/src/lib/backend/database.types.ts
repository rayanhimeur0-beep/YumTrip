export type Locale = "fr" | "en";
export type ReservationStatus = "pending_confirmation" | "confirmed" | "cancelled";
export type PaymentStatus = "not_enabled";

export type ProfileRow = {
  id: string;
  display_name: string | null;
  phone: string | null;
  preferred_locale: Locale;
  created_at: string;
  updated_at: string;
};

export type RouteRow = {
  id: string;
  slug: string;
  image_path: string;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type RouteTranslationRow = {
  route_id: string;
  locale: Locale;
  title: string;
  summary: string;
  introduction: string;
  created_at: string;
  updated_at: string;
};

export type RouteStopRow = {
  id: string;
  route_id: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type RouteStopTranslationRow = {
  route_stop_id: string;
  locale: Locale;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type RoutePriceRow = {
  id: string;
  route_id: string;
  price_cents: number;
  currency: "EUR";
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type RouteSlotRow = {
  id: string;
  route_id: string;
  starts_at: string;
  ends_at: string | null;
  time_zone: "Europe/Paris";
  capacity: number;
  reserved_places: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CartRow = {
  id: string;
  user_id: string;
  status: "open" | "checked_out" | "abandoned";
  created_at: string;
  updated_at: string;
};

export type CartItemRow = {
  id: string;
  cart_id: string;
  slot_id: string;
  participant_count: number;
  created_at: string;
  updated_at: string;
};

export type OrderRow = {
  id: string;
  owner_id: string;
  cart_id: string;
  route_id: string;
  slot_id: string;
  route_price_id: string;
  status: ReservationStatus;
  payment_status: PaymentStatus;
  participant_count: number;
  unit_price_cents: number;
  total_amount_cents: number;
  currency: "EUR";
  locale: Locale;
  route_slug_snapshot: string;
  route_title_snapshot: string;
  route_summary_snapshot: string;
  starts_at_snapshot: string;
  ends_at_snapshot: string | null;
  time_zone_snapshot: "Europe/Paris";
  created_at: string;
  updated_at: string;
};

export type ReservationRow = {
  id: string;
  order_id: string;
  owner_id: string;
  route_id: string;
  slot_id: string;
  route_price_id: string;
  status: ReservationStatus;
  payment_status: PaymentStatus;
  participant_count: number;
  unit_price_cents: number;
  total_amount_cents: number;
  currency: "EUR";
  locale: Locale;
  route_slug_snapshot: string;
  route_title_snapshot: string;
  route_summary_snapshot: string;
  starts_at_snapshot: string;
  ends_at_snapshot: string | null;
  time_zone_snapshot: "Europe/Paris";
  created_at: string;
  updated_at: string;
};

export type OrderStatusEventRow = {
  id: string;
  order_id: string;
  actor_user_id: string | null;
  from_status: ReservationStatus | null;
  to_status: ReservationStatus;
  reason: string | null;
  created_at: string;
};

export type AdminAuditEventRow = {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export type AvailableRouteSlot = {
  slot_id: string;
  starts_at: string;
  ends_at: string | null;
  time_zone: "Europe/Paris";
  available_places: number;
  unit_price_cents: number;
  currency: "EUR";
};

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export type YumTripDatabase = {
  __InternalAmplify: {
    PostgrestVersion: "14";
  };
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      routes: Table<RouteRow>;
      route_translations: Table<RouteTranslationRow>;
      route_stops: Table<RouteStopRow>;
      route_stop_translations: Table<RouteStopTranslationRow>;
      route_prices: Table<RoutePriceRow>;
      route_slots: Table<RouteSlotRow>;
      carts: Table<CartRow>;
      cart_items: Table<CartItemRow>;
      orders: Table<OrderRow>;
      reservations: Table<ReservationRow>;
      order_status_events: Table<OrderStatusEventRow>;
      admin_audit_events: Table<AdminAuditEventRow>;
    };
    Views: Record<string, never>;
    Functions: {
      ensure_profile: {
        Args: { p_display_name: string | null; p_preferred_locale: Locale };
        Returns: ProfileRow;
      };
      get_or_create_cart: {
        Args: Record<string, never>;
        Returns: string;
      };
      upsert_cart_item: {
        Args: { p_slot_id: string; p_participant_count: number };
        Returns: string;
      };
      remove_cart_item: {
        Args: { p_cart_item_id: string };
        Returns: undefined;
      };
      checkout_cart: {
        Args: { p_locale: Locale };
        Returns: { order_id: string; reservation_id: string }[];
      };
      available_route_slots: {
        Args: { p_route_id: string };
        Returns: AvailableRouteSlot[];
      };
      is_current_user_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      admin_upsert_route: {
        Args: {
          p_route_id: string | null;
          p_slug: string;
          p_image_path: string;
          p_sort_order: number;
          p_is_published: boolean;
        };
        Returns: string;
      };
      admin_upsert_route_translation: {
        Args: {
          p_route_id: string;
          p_locale: Locale;
          p_title: string;
          p_summary: string;
          p_introduction: string;
        };
        Returns: undefined;
      };
      admin_upsert_route_stop: {
        Args: { p_route_stop_id: string | null; p_route_id: string; p_sort_order: number };
        Returns: string;
      };
      admin_upsert_route_stop_translation: {
        Args: {
          p_route_stop_id: string;
          p_locale: Locale;
          p_name: string;
          p_description: string | null;
        };
        Returns: undefined;
      };
      admin_set_route_price: {
        Args: { p_route_id: string; p_price_cents: number };
        Returns: string;
      };
      admin_upsert_route_slot: {
        Args: {
          p_slot_id: string | null;
          p_route_id: string;
          p_starts_at: string;
          p_ends_at: string | null;
          p_capacity: number;
          p_is_active: boolean;
        };
        Returns: string;
      };
      admin_set_reservation_status: {
        Args: {
          p_reservation_id: string;
          p_next_status: "confirmed" | "cancelled";
          p_reason: string | null;
        };
        Returns: boolean;
      };
    };
  };
};
