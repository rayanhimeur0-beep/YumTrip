import "server-only";

import { z } from "zod";
import {
  cartItemInputSchema,
  checkoutInputSchema,
  profileInputSchema,
  reservationStatusInputSchema,
  routeInputSchema,
  routePriceInputSchema,
  routeSlotInputSchema,
  routeStopInputSchema,
  routeStopTranslationInputSchema,
  routeTranslationInputSchema,
} from "./validation";
import { getAdminBackend, getAuthenticatedBackend } from "./server";
import { requireBackendData, throwBackendError } from "./errors";

const uuidSchema = z.string().uuid();

function validatePageRange(from: number, to: number) {
  if (!Number.isInteger(from) || from < 0 || !Number.isInteger(to) || to < from || to - from > 99) {
    throw new RangeError("A page must request at most 100 rows.");
  }
}

export async function getCurrentUser() {
  const { user } = await getAuthenticatedBackend();
  return user;
}

export async function ensureProfile(input: unknown) {
  const profile = profileInputSchema.parse(input);
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client.rpc("ensure_profile", {
    p_display_name: profile.displayName ?? null,
    p_preferred_locale: profile.preferredLocale,
  });
  return requireBackendData(data, error, "profile creation");
}

export async function getOrCreateCart() {
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client.rpc("get_or_create_cart");
  return requireBackendData(data, error, "cart creation");
}

export async function getMyCart() {
  const { client } = await getAuthenticatedBackend();
  const { data: cart, error: cartError } = await client
    .from("carts")
    .select("id, user_id, status, created_at, updated_at")
    .eq("status", "open")
    .maybeSingle();

  throwBackendError(cartError);
  if (!cart) {
    return null;
  }

  const { data: items, error: itemsError } = await client
    .from("cart_items")
    .select("id, cart_id, slot_id, participant_count, created_at, updated_at")
    .eq("cart_id", cart.id)
    .order("created_at", { ascending: true });

  return {
    cart,
    items: requireBackendData(items, itemsError, "cart items"),
  };
}

export async function upsertCartItem(input: unknown) {
  const item = cartItemInputSchema.parse(input);
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client.rpc("upsert_cart_item", {
    p_slot_id: item.slotId,
    p_participant_count: item.participantCount,
  });
  return requireBackendData(data, error, "cart item update");
}

export async function removeCartItem(cartItemId: unknown) {
  const id = uuidSchema.parse(cartItemId);
  const { client } = await getAuthenticatedBackend();
  const { error } = await client.rpc("remove_cart_item", { p_cart_item_id: id });
  throwBackendError(error);
}

export async function checkoutCart(input: unknown) {
  const checkout = checkoutInputSchema.parse(input);
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client.rpc("checkout_cart", {
    p_locale: checkout.locale,
  });
  return requireBackendData(data, error, "cart checkout");
}

export async function getMyOrders(from = 0, to = 49) {
  validatePageRange(from, to);
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);
  return requireBackendData(data, error, "customer orders");
}

export async function getMyReservations(from = 0, to = 49) {
  validatePageRange(from, to);
  const { client } = await getAuthenticatedBackend();
  const { data, error } = await client
    .from("reservations")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);
  return requireBackendData(data, error, "customer reservations");
}

export async function getAdminOrders(from = 0, to = 49) {
  validatePageRange(from, to);
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);
  return requireBackendData(data, error, "administrator orders");
}

export async function getAdminReservations(from = 0, to = 49) {
  validatePageRange(from, to);
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("reservations")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);
  return requireBackendData(data, error, "administrator reservations");
}

export async function getAdminRoutes() {
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("routes")
    .select("*")
    .order("sort_order", { ascending: true });
  return requireBackendData(data, error, "administrator routes");
}

export async function getAdminRoutePrices(routeId: unknown) {
  const id = uuidSchema.parse(routeId);
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("route_prices")
    .select("id, route_id, price_cents, currency, is_active, created_at, updated_at")
    .eq("route_id", id)
    .order("created_at", { ascending: false });
  return requireBackendData(data, error, "administrator route prices");
}

export async function getAdminRouteSlots(routeId: unknown) {
  const id = uuidSchema.parse(routeId);
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("route_slots")
    .select("*")
    .eq("route_id", id)
    .order("starts_at", { ascending: true });
  return requireBackendData(data, error, "administrator route slots");
}

export async function getAdminAuditEvents(from = 0, to = 49) {
  validatePageRange(from, to);
  const { client } = await getAdminBackend();
  const { data, error } = await client
    .from("admin_audit_events")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);
  return requireBackendData(data, error, "administrator audit events");
}

export async function updateReservationStatus(input: unknown) {
  const change = reservationStatusInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { data, error } = await client.rpc("admin_set_reservation_status", {
    p_reservation_id: change.reservationId,
    p_next_status: change.status,
    p_reason: change.reason ?? null,
  });
  return requireBackendData(data, error, "reservation status update");
}

export async function saveRoute(input: unknown) {
  const route = routeInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { data, error } = await client.rpc("admin_upsert_route", {
    p_route_id: route.id ?? null,
    p_slug: route.slug,
    p_image_path: route.imagePath,
    p_sort_order: route.sortOrder,
    p_is_published: route.isPublished,
  });
  return requireBackendData(data, error, "route update");
}

export async function saveRouteTranslation(input: unknown) {
  const translation = routeTranslationInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { error } = await client.rpc("admin_upsert_route_translation", {
    p_route_id: translation.routeId,
    p_locale: translation.locale,
    p_title: translation.title,
    p_summary: translation.summary,
    p_introduction: translation.introduction,
  });
  throwBackendError(error);
}

export async function saveRouteStop(input: unknown) {
  const stop = routeStopInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { data, error } = await client.rpc("admin_upsert_route_stop", {
    p_route_stop_id: stop.id ?? null,
    p_route_id: stop.routeId,
    p_sort_order: stop.sortOrder,
  });
  return requireBackendData(data, error, "route stop update");
}

export async function saveRouteStopTranslation(input: unknown) {
  const translation = routeStopTranslationInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { error } = await client.rpc("admin_upsert_route_stop_translation", {
    p_route_stop_id: translation.routeStopId,
    p_locale: translation.locale,
    p_name: translation.name,
    p_description: translation.description ?? null,
  });
  throwBackendError(error);
}

export async function setRoutePrice(input: unknown) {
  const price = routePriceInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { data, error } = await client.rpc("admin_set_route_price", {
    p_route_id: price.routeId,
    p_price_cents: price.priceCents,
  });
  return requireBackendData(data, error, "route price update");
}

export async function saveRouteSlot(input: unknown) {
  const slot = routeSlotInputSchema.parse(input);
  const { client } = await getAdminBackend();
  const { data, error } = await client.rpc("admin_upsert_route_slot", {
    p_slot_id: slot.id ?? null,
    p_route_id: slot.routeId,
    p_starts_at: slot.startsAt,
    p_ends_at: slot.endsAt ?? null,
    p_capacity: slot.capacity,
    p_is_active: slot.isActive,
  });
  return requireBackendData(data, error, "route slot update");
}
