# YumTrip backend foundation

This phase adds the local Amplify Gen 3 backend contract and server-side access layer. It does not deploy anything, seed catalogue data, assign an administrator, or change the existing PHP application or SQLite database.

## Local prerequisites and checks

- Node.js `>=22.12.0` and npm.
- Docker for the Amplify Gen 3 local PostgreSQL/auth stack.
- The AWS Amplify Gen 3 CLI (`aws amplifygen3`) for local backend commands.

From `web/`, run the local backend and its migrations:

```powershell
aws amplifygen3 local run
```

For an already-running local stack after adding a new migration:

```powershell
aws amplifygen3 local migration apply
aws amplifygen3 local db lint --level error
```

Run the app checks separately:

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
```

The local stack supplies `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`. The publishable key and backend URL may be embedded in browser code; they do not grant privileged access. Do not put an AWS credential, database password, or service-role key in the application or GitHub.

## Database model

Both migrations are append-only and ordered by timestamp:

- `migrations/20261221113253_create_yumtrip_schema.sql` creates the tables, indexes, update timestamps, grants, RLS policies and the private administrator-membership table.
- `migrations/20261221113254_add_backend_rpcs.sql` creates the booking, cancellation and administration RPCs.

Every route has French/English translation rows and ordered stop rows. Route prices are immutable history rows: setting a new price deactivates the previous row and creates a new EUR price in integer cents. No route or price is seeded here.

One order represents one reservation. Checking out a cart with several route slots creates one order and one reservation per item in a single PostgreSQL transaction. Both tables retain route, price, locale, time and participant snapshots. Amounts are constrained to JavaScript's safe integer range so API consumers cannot silently round cents.

Slots store absolute `timestamptz` instants alongside the fixed business zone `Europe/Paris`. The application must send an ISO-8601 timestamp with an explicit UTC offset; display formatting should use `Europe/Paris`.

## Access and security

| Data | Access |
| --- | --- |
| Published routes, translations, stops and active prices | Public read; administrators can read unpublished and inactive rows |
| Slot inventory | Administrators only through table reads; the public availability RPC returns only active slots, available places and current price |
| Profiles | Signed-in owner read/update; administrator read |
| Carts and cart items | Signed-in owner read; writes only through authenticated RPCs |
| Orders, reservations and status events | Owner read; administrator read; no direct client writes |
| `private.admins` | Not exposed through the Data API; no public read/write policy |
| Administrator audit events | Administrator read; inserted only by internal RPC work |

All tables have RLS enabled. Clients receive only the grants each use requires. A user's id comes from `auth.uid()`; no endpoint accepts an owner id or role from the browser. `is_current_user_admin()` performs the server-side database role check, and each administrator RPC repeats that check in PostgreSQL. There is no public role-assignment RPC.

To grant the first administrator later, first create and verify that person's Amplify Auth user, confirm the verified email maps to the intended user id, then insert that id into `private.admins` using an authorized database-owner operation. Do not grant the role from an account signup flow or accept an email/id from a public request. No user is assigned in these migrations.

No password hashes are selected or returned. The Data API publishable key is the only key used by the application; there is no service-role client in the server layer. Ordinary user calls carry the session JWT so PostgreSQL applies RLS.

## RPC and service surface

- `ensure_profile` creates or updates only the caller's profile.
- `get_or_create_cart`, `upsert_cart_item`, and `remove_cart_item` operate only on the caller's open cart.
- `available_route_slots` exposes no raw slot inventory rows to public clients.
- `checkout_cart` ignores browser-submitted amounts: it loads the active database price, locks all involved slots in deterministic id order, checks capacity and creates orders/reservations/events while incrementing reserved places in one transaction. Any failure rolls the entire checkout back.
- `admin_set_reservation_status` accepts only `confirmed` or `cancelled`. Confirmation retains reserved places. Cancellation locks the reservation, changes its state once, decrements inventory in the same transaction, and records the order event and audit event. A repeated cancellation is a no-op; a cancelled reservation cannot be reopened.
- `admin_upsert_route`, `admin_upsert_route_translation`, `admin_upsert_route_stop`, `admin_upsert_route_stop_translation`, `admin_set_route_price`, and `admin_upsert_route_slot` provide validated catalog management. Capacity cannot be reduced below reserved places and a slot cannot be moved to another route.

There is deliberately no customer cancellation endpoint, automatic reservation expiry, payment provider, card data, `paid` state, or payment-status transition.

## Test plan for a local backend

The included unit tests cover integer-cent arithmetic, safe totals and forbidden payment/status transitions. With the local stack and two test users, also verify:

1. A customer can read only their own profile, cart, order, reservation and order events; another customer sees none of those rows.
2. Anonymous and signed-in non-admin clients cannot read unpublished routes, inactive prices, raw slot inventory, administrator audit events, or mutate catalog/order tables directly.
3. A customer cannot call any administrator RPC successfully, even when calling the Data API directly.
4. Concurrent checkouts for the last available places never produce `reserved_places > capacity`; when any cart item is unavailable, no order, reservation or capacity increment from that checkout remains.
5. Confirmation leaves `reserved_places` unchanged. Cancelling once restores exactly the reservation's participant count; repeating the cancellation does not change it again.
6. Checkout totals use the current route price, and later price or translation edits do not change existing order/reservation snapshots.

The legacy route pages remain backed by their existing static Next.js data until a later UI migration is approved. No old account or password data is imported.
