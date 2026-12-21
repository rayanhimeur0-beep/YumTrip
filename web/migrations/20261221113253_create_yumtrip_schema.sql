create schema private;

create table public.profiles (
  id text primary key references auth."user"(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 120),
  phone text check (phone is null or char_length(phone) <= 40),
  preferred_locale text not null default 'fr' check (preferred_locale in ('fr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.admins (
  user_id text primary key references auth."user"(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by text references auth."user"(id) on delete set null
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image_path text not null check (image_path like '/%'),
  sort_order integer not null check (sort_order > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index routes_published_order_idx
  on public.routes (sort_order, slug)
  where is_published;

create table public.route_translations (
  route_id uuid not null references public.routes(id) on delete cascade,
  locale text not null check (locale in ('fr', 'en')),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  summary text not null check (char_length(btrim(summary)) between 1 and 500),
  introduction text not null check (char_length(btrim(introduction)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (route_id, locale)
);

create table public.route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  sort_order integer not null check (sort_order > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (route_id, sort_order),
  unique (id, route_id)
);

create index route_stops_route_idx on public.route_stops (route_id, sort_order);

create table public.route_stop_translations (
  route_stop_id uuid not null references public.route_stops(id) on delete cascade,
  locale text not null check (locale in ('fr', 'en')),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  description text check (description is null or char_length(description) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (route_stop_id, locale)
);

create table public.route_prices (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete restrict,
  price_cents bigint not null check (price_cents > 0 and price_cents <= 9007199254740991),
  currency text not null default 'EUR' check (currency = 'EUR'),
  is_active boolean not null default true,
  created_by text references auth."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, route_id)
);

create unique index route_prices_one_active_per_route_idx
  on public.route_prices (route_id)
  where is_active;

create table public.route_slots (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz,
  time_zone text not null default 'Europe/Paris' check (time_zone = 'Europe/Paris'),
  capacity integer not null check (capacity > 0),
  reserved_places integer not null default 0
    check (reserved_places >= 0 and reserved_places <= capacity),
  is_active boolean not null default true,
  created_by text references auth."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at),
  unique (id, route_id)
);

create index route_slots_route_start_idx
  on public.route_slots (route_id, starts_at)
  where is_active;

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'checked_out', 'abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index carts_one_open_per_user_idx
  on public.carts (user_id)
  where status = 'open';

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  slot_id uuid not null references public.route_slots(id) on delete restrict,
  participant_count integer not null check (participant_count > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, slot_id)
);

create index cart_items_slot_idx on public.cart_items (slot_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null references public.profiles(id) on delete restrict,
  cart_id uuid not null references public.carts(id) on delete restrict,
  route_id uuid not null references public.routes(id) on delete restrict,
  slot_id uuid not null,
  route_price_id uuid not null,
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation', 'confirmed', 'cancelled')),
  payment_status text not null default 'not_enabled' check (payment_status = 'not_enabled'),
  participant_count integer not null check (participant_count > 0),
  unit_price_cents bigint not null check (unit_price_cents > 0),
  total_amount_cents bigint not null check (
    total_amount_cents > 0
    and total_amount_cents <= 9007199254740991
    and total_amount_cents::numeric =
      unit_price_cents::numeric * participant_count::numeric
  ),
  currency text not null default 'EUR' check (currency = 'EUR'),
  locale text not null check (locale in ('fr', 'en')),
  route_slug_snapshot text not null,
  route_title_snapshot text not null,
  route_summary_snapshot text not null,
  starts_at_snapshot timestamptz not null,
  ends_at_snapshot timestamptz,
  time_zone_snapshot text not null check (time_zone_snapshot = 'Europe/Paris'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (slot_id, route_id) references public.route_slots(id, route_id) on delete restrict,
  foreign key (route_price_id, route_id) references public.route_prices(id, route_id) on delete restrict,
  unique (id, owner_id)
);

create index orders_owner_created_idx on public.orders (owner_id, created_at desc);
create index orders_cart_idx on public.orders (cart_id);
create index orders_route_idx on public.orders (route_id);
create index orders_slot_idx on public.orders (slot_id);
create index orders_price_idx on public.orders (route_price_id);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  owner_id text not null references public.profiles(id) on delete restrict,
  route_id uuid not null references public.routes(id) on delete restrict,
  slot_id uuid not null,
  route_price_id uuid not null,
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation', 'confirmed', 'cancelled')),
  payment_status text not null default 'not_enabled' check (payment_status = 'not_enabled'),
  participant_count integer not null check (participant_count > 0),
  unit_price_cents bigint not null check (unit_price_cents > 0),
  total_amount_cents bigint not null check (
    total_amount_cents > 0
    and total_amount_cents <= 9007199254740991
    and total_amount_cents::numeric =
      unit_price_cents::numeric * participant_count::numeric
  ),
  currency text not null default 'EUR' check (currency = 'EUR'),
  locale text not null check (locale in ('fr', 'en')),
  route_slug_snapshot text not null,
  route_title_snapshot text not null,
  route_summary_snapshot text not null,
  starts_at_snapshot timestamptz not null,
  ends_at_snapshot timestamptz,
  time_zone_snapshot text not null check (time_zone_snapshot = 'Europe/Paris'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (slot_id, route_id) references public.route_slots(id, route_id) on delete restrict,
  foreign key (route_price_id, route_id) references public.route_prices(id, route_id) on delete restrict,
  foreign key (order_id, owner_id) references public.orders(id, owner_id) on delete restrict
);

create index reservations_owner_created_idx on public.reservations (owner_id, created_at desc);
create index reservations_slot_idx on public.reservations (slot_id);
create index reservations_route_idx on public.reservations (route_id);
create index reservations_price_idx on public.reservations (route_price_id);

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_user_id text references auth."user"(id) on delete set null,
  from_status text check (from_status is null or from_status in ('pending_confirmation', 'confirmed', 'cancelled')),
  to_status text not null check (to_status in ('pending_confirmation', 'confirmed', 'cancelled')),
  reason text check (reason is null or char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

create index order_status_events_order_created_idx
  on public.order_status_events (order_id, created_at);

create table public.admin_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id text references auth."user"(id) on delete set null,
  action text not null check (char_length(action) between 1 and 100),
  entity_type text not null check (char_length(entity_type) between 1 and 80),
  entity_id uuid,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index admin_audit_events_actor_created_idx
  on public.admin_audit_events (actor_user_id, created_at desc);
create index admin_audit_events_entity_idx
  on public.admin_audit_events (entity_type, entity_id, created_at desc);

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admins a
    where a.user_id = (select auth.uid())
  )
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end
$$;

revoke all on function private.touch_updated_at() from public;

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger routes_touch_updated_at before update on public.routes
  for each row execute function private.touch_updated_at();
create trigger route_translations_touch_updated_at before update on public.route_translations
  for each row execute function private.touch_updated_at();
create trigger route_stops_touch_updated_at before update on public.route_stops
  for each row execute function private.touch_updated_at();
create trigger route_stop_translations_touch_updated_at before update on public.route_stop_translations
  for each row execute function private.touch_updated_at();
create trigger route_prices_touch_updated_at before update on public.route_prices
  for each row execute function private.touch_updated_at();
create trigger route_slots_touch_updated_at before update on public.route_slots
  for each row execute function private.touch_updated_at();
create trigger carts_touch_updated_at before update on public.carts
  for each row execute function private.touch_updated_at();
create trigger cart_items_touch_updated_at before update on public.cart_items
  for each row execute function private.touch_updated_at();
create trigger orders_touch_updated_at before update on public.orders
  for each row execute function private.touch_updated_at();
create trigger reservations_touch_updated_at before update on public.reservations
  for each row execute function private.touch_updated_at();

alter table public.profiles enable row level security;
alter table private.admins enable row level security;
alter table public.routes enable row level security;
alter table public.route_translations enable row level security;
alter table public.route_stops enable row level security;
alter table public.route_stop_translations enable row level security;
alter table public.route_prices enable row level security;
alter table public.route_slots enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;
alter table public.order_status_events enable row level security;
alter table public.admin_audit_events enable row level security;

create policy profiles_select_owner_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_update_owner on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy routes_read_published_or_admin on public.routes
  for select to anon, authenticated
  using (is_published or (select private.is_admin()));
create policy route_translations_read_published_or_admin on public.route_translations
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.routes r
      where r.id = route_id and r.is_published
    )
  );
create policy route_stops_read_published_or_admin on public.route_stops
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.routes r
      where r.id = route_id and r.is_published
    )
  );
create policy route_stop_translations_read_published_or_admin on public.route_stop_translations
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1
      from public.route_stops s
      join public.routes r on r.id = s.route_id
      where s.id = route_stop_id and r.is_published
    )
  );
create policy route_prices_read_active_or_admin on public.route_prices
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or (
      is_active
      and exists (
        select 1 from public.routes r
        where r.id = route_id and r.is_published
      )
    )
  );
create policy route_slots_admin_read on public.route_slots
  for select to authenticated
  using ((select private.is_admin()));

create policy carts_select_owner on public.carts
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy cart_items_select_owner on public.cart_items
  for select to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = (select auth.uid())
    )
  );

create policy orders_select_owner_or_admin on public.orders
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy reservations_select_owner_or_admin on public.reservations
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy order_status_events_select_owner_or_admin on public.order_status_events
  for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.owner_id = (select auth.uid())
    )
  );
create policy admin_audit_events_select_admin on public.admin_audit_events
  for select to authenticated
  using ((select private.is_admin()));

grant select on public.routes, public.route_translations, public.route_stops,
  public.route_stop_translations to anon, authenticated;
grant select (id, route_id, price_cents, currency, is_active, created_at, updated_at)
  on public.route_prices to anon, authenticated;
grant select on public.profiles, public.carts, public.cart_items, public.orders,
  public.reservations, public.order_status_events, public.admin_audit_events to authenticated;
grant update (display_name, phone, preferred_locale) on public.profiles to authenticated;
grant select on public.route_slots to authenticated;
