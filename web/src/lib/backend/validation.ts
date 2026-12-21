import { z } from "zod";
import type { Locale, ReservationStatus } from "./database.types";

export const localeSchema = z.enum(["fr", "en"]);

export const profileInputSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120).nullable().optional(),
    preferredLocale: localeSchema,
  })
  .strict();

export const cartItemInputSchema = z
  .object({
    slotId: z.string().uuid(),
    participantCount: z.number().int().positive(),
  })
  .strict();

export const checkoutInputSchema = z
  .object({
    locale: localeSchema,
  })
  .strict();

export const reservationStatusInputSchema = z
  .object({
    reservationId: z.string().uuid(),
    status: z.enum(["confirmed", "cancelled"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const routeInputSchema = z
  .object({
    id: z.string().uuid().nullable().optional(),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    imagePath: z.string().startsWith("/").refine((path) => !path.includes("..")),
    sortOrder: z.number().int().positive(),
    isPublished: z.boolean(),
  })
  .strict();

export const routeTranslationInputSchema = z
  .object({
    routeId: z.string().uuid(),
    locale: localeSchema,
    title: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(500),
    introduction: z.string().trim().min(1).max(4000),
  })
  .strict();

export const routeStopInputSchema = z
  .object({
    id: z.string().uuid().nullable().optional(),
    routeId: z.string().uuid(),
    sortOrder: z.number().int().positive(),
  })
  .strict();

export const routeStopTranslationInputSchema = z
  .object({
    routeStopId: z.string().uuid(),
    locale: localeSchema,
    name: z.string().trim().min(1).max(160),
    description: z.string().max(2000).nullable().optional(),
  })
  .strict();

export const routePriceInputSchema = z
  .object({
    routeId: z.string().uuid(),
    priceCents: z.number().int().positive().refine(Number.isSafeInteger),
  })
  .strict();

export const routeSlotInputSchema = z
  .object({
    id: z.string().uuid().nullable().optional(),
    routeId: z.string().uuid(),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }).nullable().optional(),
    capacity: z.number().int().positive(),
    isActive: z.boolean(),
  })
  .strict()
  .refine(
    ({ startsAt, endsAt }) => endsAt == null || Date.parse(endsAt) > Date.parse(startsAt),
    { path: ["endsAt"], message: "End time must be after start time" },
  );

export function calculateTotalCents(unitPriceCents: number, participantCount: number): number {
  if (!Number.isSafeInteger(unitPriceCents) || unitPriceCents <= 0) {
    throw new RangeError("Unit price must be a positive safe integer in cents");
  }
  if (!Number.isSafeInteger(participantCount) || participantCount <= 0) {
    throw new RangeError("Participant count must be a positive safe integer");
  }

  const total = unitPriceCents * participantCount;
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Total amount exceeds the safe integer range");
  }
  return total;
}

export type ProfileInput = {
  displayName?: string | null;
  preferredLocale: Locale;
};

export type CheckoutInput = {
  locale: Locale;
};

export type ReservationStatusInput = {
  reservationId: string;
  status: Extract<ReservationStatus, "confirmed" | "cancelled">;
  reason?: string | null;
};
