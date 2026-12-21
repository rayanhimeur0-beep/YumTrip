import assert from "node:assert/strict";
import test from "node:test";
import { calculateTotalCents, reservationStatusInputSchema, routePriceInputSchema } from "./validation";

test("calculates EUR totals using integer cents", () => {
  assert.equal(calculateTotalCents(1250, 3), 3750);
});

test("rejects invalid and unsafe totals", () => {
  assert.throws(() => calculateTotalCents(0, 1), RangeError);
  assert.throws(() => calculateTotalCents(100, 0), RangeError);
  assert.throws(() => calculateTotalCents(Number.MAX_SAFE_INTEGER, 2), RangeError);
  assert.equal(routePriceInputSchema.safeParse({
    routeId: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    priceCents: 0,
  }).success, false);
});

test("admin reservation transitions cannot set pending or paid states", () => {
  const reservationId = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
  assert.equal(
    reservationStatusInputSchema.safeParse({ reservationId, status: "cancelled" }).success,
    true,
  );
  assert.equal(
    reservationStatusInputSchema.safeParse({ reservationId, status: "pending_confirmation" }).success,
    false,
  );
  assert.equal(
    reservationStatusInputSchema.safeParse({ reservationId, status: "paid" }).success,
    false,
  );
});
