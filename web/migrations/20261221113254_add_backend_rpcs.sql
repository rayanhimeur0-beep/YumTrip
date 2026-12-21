create function private.require_user_id()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user_id text := auth.uid();
begin
  if v_user_id is null then
    raise exception 'AUTHENTICATION_REQUIRED' using errcode = '28000';
  end if;
  return v_user_id;
end
$$;

create function private.require_admin()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user_id text := private.require_user_id();
begin
  if not private.is_admin() then
    raise exception 'ADMIN_REQUIRED' using errcode = '42501';
  end if;
  return v_user_id;
end
$$;

create function private.record_admin_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_details jsonb
)
returns void
language sql
set search_path = ''
as $$
  insert into public.admin_audit_events (actor_user_id, action, entity_type, entity_id, details)
  values ((select auth.uid()), p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb))
$$;

create function private.ensure_profile(
  p_display_name text,
  p_preferred_locale text
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id text := private.require_user_id();
  v_profile public.profiles;
begin
  if p_preferred_locale is not null and p_preferred_locale not in ('fr', 'en') then
    raise exception 'INVALID_LOCALE' using errcode = '22023';
  end if;

  insert into public.profiles (id, display_name, preferred_locale)
  values (v_user_id, nullif(btrim(p_display_name), ''), coalesce(p_preferred_locale, 'fr'))
  on conflict (id) do update
    set display_name = coalesce(excluded.display_name, public.profiles.display_name),
        preferred_locale = coalesce(p_preferred_locale, public.profiles.preferred_locale)
  returning * into v_profile;

  return v_profile;
end
$$;

create function private.get_or_create_cart()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id text := private.require_user_id();
  v_cart_id uuid;
begin
  perform private.ensure_profile(null, null);

  select c.id into v_cart_id
  from public.carts c
  where c.user_id = v_user_id and c.status = 'open'
  for update;

  if v_cart_id is null then
    begin
      insert into public.carts (user_id) values (v_user_id)
      returning id into v_cart_id;
    exception when unique_violation then
      select c.id into v_cart_id
      from public.carts c
      where c.user_id = v_user_id and c.status = 'open'
      for update;
    end;
  end if;

  return v_cart_id;
end
$$;

create function private.upsert_cart_item(
  p_slot_id uuid,
  p_participant_count integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cart_id uuid := private.get_or_create_cart();
  v_item_id uuid;
  v_capacity integer;
begin
  if p_participant_count is null or p_participant_count <= 0 then
    raise exception 'INVALID_PARTICIPANT_COUNT' using errcode = '22023';
  end if;

  select s.capacity into v_capacity
  from public.route_slots s
  join public.routes r on r.id = s.route_id
  where s.id = p_slot_id and s.is_active and r.is_published
  for share of s;

  if not found then
    raise exception 'SLOT_NOT_AVAILABLE' using errcode = 'P0002';
  end if;

  if p_participant_count > v_capacity then
    raise exception 'PARTICIPANT_COUNT_EXCEEDS_CAPACITY' using errcode = '22023';
  end if;

  insert into public.cart_items (cart_id, slot_id, participant_count)
  values (v_cart_id, p_slot_id, p_participant_count)
  on conflict (cart_id, slot_id) do update
    set participant_count = excluded.participant_count
  returning id into v_item_id;

  return v_item_id;
end
$$;

create function private.remove_cart_item(p_cart_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id text := private.require_user_id();
  v_deleted integer;
begin
  delete from public.cart_items ci
  using public.carts c
  where ci.id = p_cart_item_id
    and ci.cart_id = c.id
    and c.user_id = v_user_id
    and c.status = 'open';

  get diagnostics v_deleted = row_count;
  if v_deleted = 0 then
    raise exception 'CART_ITEM_NOT_FOUND' using errcode = 'P0002';
  end if;
end
$$;

create function private.checkout_cart(p_locale text)
returns table (order_id uuid, reservation_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id text := private.require_user_id();
  v_cart_id uuid;
  v_item record;
  v_route_id uuid;
  v_route_slug text;
  v_route_title text;
  v_route_summary text;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_time_zone text;
  v_price_id uuid;
  v_price_cents bigint;
  v_total_cents bigint;
  v_order_id uuid;
  v_reservation_id uuid;
begin
  if p_locale is null or p_locale not in ('fr', 'en') then
    raise exception 'INVALID_LOCALE' using errcode = '22023';
  end if;

  select c.id into v_cart_id
  from public.carts c
  where c.user_id = v_user_id and c.status = 'open'
  for update;

  if v_cart_id is null then
    raise exception 'OPEN_CART_NOT_FOUND' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.cart_items ci where ci.cart_id = v_cart_id
  ) then
    raise exception 'CART_IS_EMPTY' using errcode = '22023';
  end if;

  perform s.id
  from public.route_slots s
  join public.cart_items ci on ci.slot_id = s.id
  where ci.cart_id = v_cart_id
  order by s.id
  for update of s;

  for v_item in
    select ci.slot_id, ci.participant_count
    from public.cart_items ci
    where ci.cart_id = v_cart_id
    order by ci.slot_id
  loop
    select s.route_id, r.slug, s.starts_at, s.ends_at, s.time_zone
      into v_route_id, v_route_slug, v_starts_at, v_ends_at, v_time_zone
    from public.route_slots s
    join public.routes r on r.id = s.route_id
    where s.id = v_item.slot_id and s.is_active and r.is_published;

    if not found then
      raise exception 'SLOT_NOT_AVAILABLE' using errcode = 'P0002';
    end if;

    select rp.id, rp.price_cents
      into v_price_id, v_price_cents
    from public.route_prices rp
    where rp.route_id = v_route_id and rp.is_active;

    if not found then
      raise exception 'ROUTE_PRICE_NOT_CONFIGURED' using errcode = 'P0002';
    end if;

    select rt.title, rt.summary
      into v_route_title, v_route_summary
    from public.route_translations rt
    where rt.route_id = v_route_id and rt.locale = p_locale;

    if not found then
      raise exception 'ROUTE_TRANSLATION_NOT_CONFIGURED' using errcode = 'P0002';
    end if;

    update public.route_slots s
      set reserved_places = (s.reserved_places::bigint + v_item.participant_count::bigint)::integer
    where s.id = v_item.slot_id
      and s.is_active
      and s.reserved_places::bigint + v_item.participant_count::bigint <= s.capacity;

    if not found then
      raise exception 'SLOT_CAPACITY_EXCEEDED' using errcode = '23514';
    end if;

    if v_price_cents::numeric * v_item.participant_count::numeric > 9007199254740991 then
      raise exception 'TOTAL_AMOUNT_EXCEEDS_SAFE_INTEGER' using errcode = '22003';
    end if;
    v_total_cents := (v_price_cents::numeric * v_item.participant_count::numeric)::bigint;

    insert into public.orders (
      owner_id, cart_id, route_id, slot_id, route_price_id,
      participant_count, unit_price_cents, total_amount_cents, currency, locale,
      route_slug_snapshot, route_title_snapshot, route_summary_snapshot,
      starts_at_snapshot, ends_at_snapshot, time_zone_snapshot
    )
    values (
      v_user_id, v_cart_id, v_route_id, v_item.slot_id, v_price_id,
      v_item.participant_count, v_price_cents, v_total_cents, 'EUR', p_locale,
      v_route_slug, v_route_title, v_route_summary,
      v_starts_at, v_ends_at, v_time_zone
    )
    returning id into v_order_id;

    insert into public.reservations (
      order_id, owner_id, route_id, slot_id, route_price_id,
      participant_count, unit_price_cents, total_amount_cents, currency, locale,
      route_slug_snapshot, route_title_snapshot, route_summary_snapshot,
      starts_at_snapshot, ends_at_snapshot, time_zone_snapshot
    )
    values (
      v_order_id, v_user_id, v_route_id, v_item.slot_id, v_price_id,
      v_item.participant_count, v_price_cents, v_total_cents, 'EUR', p_locale,
      v_route_slug, v_route_title, v_route_summary,
      v_starts_at, v_ends_at, v_time_zone
    )
    returning id into v_reservation_id;

    insert into public.order_status_events (
      order_id, actor_user_id, from_status, to_status, reason
    )
    values (v_order_id, v_user_id, null, 'pending_confirmation', null);

    order_id := v_order_id;
    reservation_id := v_reservation_id;
    return next;
  end loop;

  update public.carts set status = 'checked_out' where id = v_cart_id;
end
$$;

create function public.ensure_profile(
  p_display_name text default null,
  p_preferred_locale text default 'fr'
)
returns public.profiles
language sql
security invoker
set search_path = ''
as $$
  select private.ensure_profile(p_display_name, p_preferred_locale)
$$;

create function public.get_or_create_cart()
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.get_or_create_cart()
$$;

create function public.upsert_cart_item(
  p_slot_id uuid,
  p_participant_count integer
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.upsert_cart_item(p_slot_id, p_participant_count)
$$;

create function public.remove_cart_item(p_cart_item_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.remove_cart_item(p_cart_item_id)
$$;

create function public.checkout_cart(p_locale text)
returns table (order_id uuid, reservation_id uuid)
language sql
security invoker
set search_path = ''
as $$
  select * from private.checkout_cart(p_locale)
$$;

create function public.available_route_slots(p_route_id uuid)
returns table (
  slot_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  time_zone text,
  available_places integer,
  unit_price_cents bigint,
  currency text
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.starts_at, s.ends_at, s.time_zone,
         s.capacity - s.reserved_places, rp.price_cents, rp.currency
  from public.route_slots s
  join public.routes r on r.id = s.route_id
  join public.route_prices rp on rp.route_id = r.id and rp.is_active
  where r.id = p_route_id
    and r.is_published
    and s.is_active
    and s.reserved_places < s.capacity
  order by s.starts_at, s.id
$$;

create function public.is_current_user_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_admin()
$$;

create function private.admin_upsert_route(
  p_route_id uuid,
  p_slug text,
  p_image_path text,
  p_sort_order integer,
  p_is_published boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
  v_route_id uuid;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or p_image_path is null or left(p_image_path, 1) <> '/'
    or strpos(p_image_path, '..') > 0
    or p_sort_order is null or p_sort_order <= 0
    or p_is_published is null then
    raise exception 'INVALID_ROUTE' using errcode = '22023';
  end if;

  if p_route_id is null then
    insert into public.routes (slug, image_path, sort_order, is_published)
    values (p_slug, p_image_path, p_sort_order, p_is_published)
    returning id into v_route_id;
    perform private.record_admin_audit(
      'route.created', 'route', v_route_id,
      pg_catalog.jsonb_build_object('slug', p_slug, 'published', p_is_published)
    );
  else
    update public.routes
      set slug = p_slug, image_path = p_image_path,
          sort_order = p_sort_order, is_published = p_is_published
    where id = p_route_id
    returning id into v_route_id;

    if not found then
      raise exception 'ROUTE_NOT_FOUND' using errcode = 'P0002';
    end if;

    perform private.record_admin_audit(
      'route.updated', 'route', v_route_id,
      pg_catalog.jsonb_build_object('slug', p_slug, 'published', p_is_published)
    );
  end if;

  return v_route_id;
end
$$;

create function private.admin_upsert_route_translation(
  p_route_id uuid,
  p_locale text,
  p_title text,
  p_summary text,
  p_introduction text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
begin
  if p_locale is null or p_locale not in ('fr', 'en')
    or p_title is null or char_length(btrim(p_title)) not between 1 and 160
    or p_summary is null or char_length(btrim(p_summary)) not between 1 and 500
    or p_introduction is null or char_length(btrim(p_introduction)) not between 1 and 4000 then
    raise exception 'INVALID_ROUTE_TRANSLATION' using errcode = '22023';
  end if;

  insert into public.route_translations (route_id, locale, title, summary, introduction)
  values (p_route_id, p_locale, p_title, p_summary, p_introduction)
  on conflict (route_id, locale) do update
    set title = excluded.title, summary = excluded.summary, introduction = excluded.introduction;

  perform private.record_admin_audit(
    'route.translation_saved', 'route', p_route_id,
    pg_catalog.jsonb_build_object('locale', p_locale)
  );
end
$$;

create function private.admin_upsert_route_stop(
  p_route_stop_id uuid,
  p_route_id uuid,
  p_sort_order integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
  v_route_stop_id uuid;
begin
  if p_route_id is null or p_sort_order is null or p_sort_order <= 0 then
    raise exception 'INVALID_ROUTE_STOP' using errcode = '22023';
  end if;

  if p_route_stop_id is null then
    insert into public.route_stops (route_id, sort_order)
    values (p_route_id, p_sort_order)
    returning id into v_route_stop_id;
  else
    update public.route_stops
      set route_id = p_route_id, sort_order = p_sort_order
    where id = p_route_stop_id
    returning id into v_route_stop_id;

    if not found then
      raise exception 'ROUTE_STOP_NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;

  perform private.record_admin_audit(
    case when p_route_stop_id is null then 'route_stop.created' else 'route_stop.updated' end,
    'route_stop', v_route_stop_id,
    pg_catalog.jsonb_build_object('route_id', p_route_id, 'sort_order', p_sort_order)
  );
  return v_route_stop_id;
end
$$;

create function private.admin_upsert_route_stop_translation(
  p_route_stop_id uuid,
  p_locale text,
  p_name text,
  p_description text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
begin
  if p_locale is null or p_locale not in ('fr', 'en')
    or p_name is null or char_length(btrim(p_name)) not between 1 and 160
    or (p_description is not null and char_length(p_description) > 2000) then
    raise exception 'INVALID_ROUTE_STOP_TRANSLATION' using errcode = '22023';
  end if;

  insert into public.route_stop_translations (route_stop_id, locale, name, description)
  values (p_route_stop_id, p_locale, p_name, p_description)
  on conflict (route_stop_id, locale) do update
    set name = excluded.name, description = excluded.description;

  perform private.record_admin_audit(
    'route_stop.translation_saved', 'route_stop', p_route_stop_id,
    pg_catalog.jsonb_build_object('locale', p_locale)
  );
end
$$;

create function private.admin_set_route_price(
  p_route_id uuid,
  p_price_cents bigint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
  v_price_id uuid;
  v_previous_price bigint;
begin
  if p_price_cents is null or p_price_cents <= 0 or p_price_cents > 9007199254740991 then
    raise exception 'INVALID_PRICE' using errcode = '22023';
  end if;

  perform 1 from public.routes r where r.id = p_route_id for update;
  if not found then
    raise exception 'ROUTE_NOT_FOUND' using errcode = 'P0002';
  end if;

  select rp.price_cents into v_previous_price
  from public.route_prices rp
  where rp.route_id = p_route_id and rp.is_active
  for update;

  update public.route_prices set is_active = false
  where route_id = p_route_id and is_active;

  insert into public.route_prices (route_id, price_cents, currency, is_active, created_by)
  values (p_route_id, p_price_cents, 'EUR', true, v_actor_id)
  returning id into v_price_id;

  perform private.record_admin_audit(
    'route.price_changed', 'route', p_route_id,
    pg_catalog.jsonb_build_object('previous_price_cents', v_previous_price, 'price_cents', p_price_cents)
  );
  return v_price_id;
end
$$;

create function private.admin_upsert_route_slot(
  p_slot_id uuid,
  p_route_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_capacity integer,
  p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
  v_slot_id uuid;
  v_existing_route_id uuid;
  v_reserved_places integer;
begin
  if p_route_id is null or p_starts_at is null
    or (p_ends_at is not null and p_ends_at <= p_starts_at)
    or p_capacity is null or p_capacity <= 0
    or p_is_active is null then
    raise exception 'INVALID_ROUTE_SLOT' using errcode = '22023';
  end if;

  perform 1 from public.routes r where r.id = p_route_id;
  if not found then
    raise exception 'ROUTE_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_slot_id is null then
    insert into public.route_slots (
      route_id, starts_at, ends_at, time_zone, capacity, is_active, created_by
    )
    values (p_route_id, p_starts_at, p_ends_at, 'Europe/Paris', p_capacity, p_is_active, v_actor_id)
    returning id into v_slot_id;
  else
    select s.route_id, s.reserved_places
      into v_existing_route_id, v_reserved_places
    from public.route_slots s
    where s.id = p_slot_id
    for update;

    if not found then
      raise exception 'SLOT_NOT_FOUND' using errcode = 'P0002';
    end if;
    if v_existing_route_id <> p_route_id then
      raise exception 'SLOT_ROUTE_CANNOT_CHANGE' using errcode = '22023';
    end if;
    if p_capacity < v_reserved_places then
      raise exception 'CAPACITY_BELOW_RESERVED_PLACES' using errcode = '23514';
    end if;

    update public.route_slots
      set starts_at = p_starts_at, ends_at = p_ends_at,
          capacity = p_capacity, is_active = p_is_active
    where id = p_slot_id
    returning id into v_slot_id;
  end if;

  perform private.record_admin_audit(
    case when p_slot_id is null then 'route_slot.created' else 'route_slot.updated' end,
    'route_slot', v_slot_id,
    pg_catalog.jsonb_build_object(
      'route_id', p_route_id, 'capacity', p_capacity, 'active', p_is_active,
      'starts_at', p_starts_at, 'ends_at', p_ends_at
    )
  );
  return v_slot_id;
end
$$;

create function private.admin_set_reservation_status(
  p_reservation_id uuid,
  p_next_status text,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id text := private.require_admin();
  v_reservation public.reservations;
  v_previous_status text;
begin
  if p_next_status is null or p_next_status not in ('confirmed', 'cancelled')
    or (p_reason is not null and char_length(p_reason) > 500) then
    raise exception 'INVALID_RESERVATION_TRANSITION' using errcode = '22023';
  end if;

  select r.* into v_reservation
  from public.reservations r
  where r.id = p_reservation_id
  for update;

  if not found then
    raise exception 'RESERVATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_previous_status := v_reservation.status;

  if v_previous_status = p_next_status then
    return false;
  end if;
  if v_previous_status = 'cancelled' then
    raise exception 'CANCELLED_RESERVATION_CANNOT_BE_REOPENED' using errcode = '22023';
  end if;

  if p_next_status = 'cancelled' then
    update public.route_slots s
      set reserved_places = s.reserved_places - v_reservation.participant_count
    where s.id = v_reservation.slot_id
      and s.reserved_places >= v_reservation.participant_count;

    if not found then
      raise exception 'RESERVED_PLACES_INCONSISTENT' using errcode = '23514';
    end if;
  end if;

  update public.reservations
    set status = p_next_status
  where id = p_reservation_id;

  update public.orders
    set status = p_next_status
  where id = v_reservation.order_id;

  insert into public.order_status_events (
    order_id, actor_user_id, from_status, to_status, reason
  )
  values (
    v_reservation.order_id, v_actor_id, v_previous_status, p_next_status,
    nullif(btrim(p_reason), '')
  );

  perform private.record_admin_audit(
    'reservation.status_changed', 'reservation', p_reservation_id,
    pg_catalog.jsonb_build_object(
      'from_status', v_previous_status, 'to_status', p_next_status,
      'order_id', v_reservation.order_id, 'reason', nullif(btrim(p_reason), '')
    )
  );

  return true;
end
$$;

create function public.admin_upsert_route(
  p_route_id uuid,
  p_slug text,
  p_image_path text,
  p_sort_order integer,
  p_is_published boolean
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.admin_upsert_route(p_route_id, p_slug, p_image_path, p_sort_order, p_is_published)
$$;

create function public.admin_upsert_route_translation(
  p_route_id uuid,
  p_locale text,
  p_title text,
  p_summary text,
  p_introduction text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.admin_upsert_route_translation(p_route_id, p_locale, p_title, p_summary, p_introduction)
$$;

create function public.admin_upsert_route_stop(
  p_route_stop_id uuid,
  p_route_id uuid,
  p_sort_order integer
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.admin_upsert_route_stop(p_route_stop_id, p_route_id, p_sort_order)
$$;

create function public.admin_upsert_route_stop_translation(
  p_route_stop_id uuid,
  p_locale text,
  p_name text,
  p_description text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.admin_upsert_route_stop_translation(p_route_stop_id, p_locale, p_name, p_description)
$$;

create function public.admin_set_route_price(p_route_id uuid, p_price_cents bigint)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.admin_set_route_price(p_route_id, p_price_cents)
$$;

create function public.admin_upsert_route_slot(
  p_slot_id uuid,
  p_route_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_capacity integer,
  p_is_active boolean
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.admin_upsert_route_slot(
    p_slot_id, p_route_id, p_starts_at, p_ends_at, p_capacity, p_is_active
  )
$$;

create function public.admin_set_reservation_status(
  p_reservation_id uuid,
  p_next_status text,
  p_reason text default null
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.admin_set_reservation_status(p_reservation_id, p_next_status, p_reason)
$$;

revoke all on function private.require_user_id() from public;
revoke all on function private.require_admin() from public;
revoke all on function private.record_admin_audit(text, text, uuid, jsonb) from public;
revoke all on function private.ensure_profile(text, text) from public;
revoke all on function private.get_or_create_cart() from public;
revoke all on function private.upsert_cart_item(uuid, integer) from public;
revoke all on function private.remove_cart_item(uuid) from public;
revoke all on function private.checkout_cart(text) from public;
revoke all on function private.admin_upsert_route(uuid, text, text, integer, boolean) from public;
revoke all on function private.admin_upsert_route_translation(uuid, text, text, text, text) from public;
revoke all on function private.admin_upsert_route_stop(uuid, uuid, integer) from public;
revoke all on function private.admin_upsert_route_stop_translation(uuid, text, text, text) from public;
revoke all on function private.admin_set_route_price(uuid, bigint) from public;
revoke all on function private.admin_upsert_route_slot(uuid, uuid, timestamptz, timestamptz, integer, boolean) from public;
revoke all on function private.admin_set_reservation_status(uuid, text, text) from public;

grant execute on function private.ensure_profile(text, text) to authenticated;
grant execute on function private.get_or_create_cart() to authenticated;
grant execute on function private.upsert_cart_item(uuid, integer) to authenticated;
grant execute on function private.remove_cart_item(uuid) to authenticated;
grant execute on function private.checkout_cart(text) to authenticated;
grant execute on function private.admin_upsert_route(uuid, text, text, integer, boolean) to authenticated;
grant execute on function private.admin_upsert_route_translation(uuid, text, text, text, text) to authenticated;
grant execute on function private.admin_upsert_route_stop(uuid, uuid, integer) to authenticated;
grant execute on function private.admin_upsert_route_stop_translation(uuid, text, text, text) to authenticated;
grant execute on function private.admin_set_route_price(uuid, bigint) to authenticated;
grant execute on function private.admin_upsert_route_slot(uuid, uuid, timestamptz, timestamptz, integer, boolean) to authenticated;
grant execute on function private.admin_set_reservation_status(uuid, text, text) to authenticated;

revoke all on function public.ensure_profile(text, text) from public;
revoke all on function public.get_or_create_cart() from public;
revoke all on function public.upsert_cart_item(uuid, integer) from public;
revoke all on function public.remove_cart_item(uuid) from public;
revoke all on function public.checkout_cart(text) from public;
revoke all on function public.available_route_slots(uuid) from public;
revoke all on function public.is_current_user_admin() from public;
revoke all on function public.admin_upsert_route(uuid, text, text, integer, boolean) from public;
revoke all on function public.admin_upsert_route_translation(uuid, text, text, text, text) from public;
revoke all on function public.admin_upsert_route_stop(uuid, uuid, integer) from public;
revoke all on function public.admin_upsert_route_stop_translation(uuid, text, text, text) from public;
revoke all on function public.admin_set_route_price(uuid, bigint) from public;
revoke all on function public.admin_upsert_route_slot(uuid, uuid, timestamptz, timestamptz, integer, boolean) from public;
revoke all on function public.admin_set_reservation_status(uuid, text, text) from public;

grant execute on function public.ensure_profile(text, text) to authenticated;
grant execute on function public.get_or_create_cart() to authenticated;
grant execute on function public.upsert_cart_item(uuid, integer) to authenticated;
grant execute on function public.remove_cart_item(uuid) to authenticated;
grant execute on function public.checkout_cart(text) to authenticated;
grant execute on function public.available_route_slots(uuid) to anon, authenticated;
grant execute on function public.is_current_user_admin() to authenticated;
grant execute on function public.admin_upsert_route(uuid, text, text, integer, boolean) to authenticated;
grant execute on function public.admin_upsert_route_translation(uuid, text, text, text, text) to authenticated;
grant execute on function public.admin_upsert_route_stop(uuid, uuid, integer) to authenticated;
grant execute on function public.admin_upsert_route_stop_translation(uuid, text, text, text) to authenticated;
grant execute on function public.admin_set_route_price(uuid, bigint) to authenticated;
grant execute on function public.admin_upsert_route_slot(uuid, uuid, timestamptz, timestamptz, integer, boolean) to authenticated;
grant execute on function public.admin_set_reservation_status(uuid, text, text) to authenticated;
