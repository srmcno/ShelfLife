-- Shelf Life: Shared Parlour shelves, live presence, doorbells, and live play lobbies.
-- Run after 0001_accounts_and_saves.sql, 0002_social.sql, and 0003_postbox_visits.sql
-- (and 0008_covens.sql if linking a coven). Safe to run more than once.
--
-- Security invariants:
--   * every table cascades from auth.users (or a shared shelf), so delete_my_account() removes all of it;
--   * row level security is enabled everywhere with zero direct grants to public/anon/authenticated;
--   * every read and write is a security definer function starting from private.require_user();
--   * short P0001 refusal tokens only; no unmoderated free text is stored for communal notes.

create table if not exists public.shared_shelves (
  id uuid primary key default gen_random_uuid(),
  founder uuid not null references auth.users(id) on delete cascade,
  coven_id uuid,
  name_a text not null check (name_a ~ '^[a-z0-9-]{1,24}$'),
  name_b text not null check (name_b ~ '^[a-z0-9-]{1,24}$'),
  invite_code text unique not null check (invite_code ~ '^[A-HJKMNP-Z2-9]{8}$'),
  room_decor text not null default 'aubergine' check (room_decor ~ '^[a-z0-9-]{1,24}$'),
  rev bigint not null default 1 check (rev >= 1),
  last_care_by uuid references auth.users(id) on delete set null,
  last_care_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shared_shelves_coven_idx on public.shared_shelves(coven_id) where coven_id is not null;

create table if not exists public.shared_shelf_members (
  shelf_id uuid not null references public.shared_shelves(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('founder', 'member')),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (shelf_id, user_id)
);
create index if not exists shared_shelf_members_user_idx on public.shared_shelf_members(user_id);

create table if not exists public.shared_shelf_slots (
  shelf_id uuid not null references public.shared_shelves(id) on delete cascade,
  slot integer not null check (slot between 0 and 11),
  owner_id uuid not null references auth.users(id) on delete cascade,
  item_kind text not null check (item_kind in ('pet', 'prop')),
  item_id text not null check (item_id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  payload jsonb not null default '{}'::jsonb check (octet_length(payload::text) <= 150000),
  food smallint not null default 72 check (food between 0 and 100),
  fuss smallint not null default 72 check (fuss between 0 and 100),
  clean smallint not null default 72 check (clean between 0 and 100),
  prop_state smallint not null default 0 check (prop_state between 0 and 2),
  cared_at timestamptz not null default now(),
  primary key (shelf_id, slot),
  unique (shelf_id, owner_id, item_kind, item_id)
);
create index if not exists shared_shelf_slots_owner_idx on public.shared_shelf_slots(shelf_id, owner_id);

create table if not exists public.shared_shelf_vigils (
  id uuid primary key default gen_random_uuid(),
  shelf_id uuid not null references public.shared_shelves(id) on delete cascade,
  first_user uuid references auth.users(id) on delete set null,
  second_user uuid references auth.users(id) on delete set null,
  souls smallint not null default 8 check (souls between 1 and 25),
  claimed_by uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now()
);
create index if not exists shared_shelf_vigils_shelf_idx on public.shared_shelf_vigils(shelf_id, created_at desc);

create table if not exists public.live_lobbies (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null check (invite_code ~ '^[A-HJKMNP-Z2-9]{8}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  guest_id uuid references auth.users(id) on delete set null,
  shelf_id uuid references public.shared_shelves(id) on delete set null,
  mode text not null check (mode in ('seance_coop', 'seance_vs', 'court_live', 'outing_joint')),
  status text not null default 'open' check (status in ('open', 'active', 'finished', 'closed')),
  seed integer not null default 4242,
  host_pet jsonb not null default '{}'::jsonb check (octet_length(host_pet::text) <= 150000),
  guest_pet jsonb check (guest_pet is null or octet_length(guest_pet::text) <= 150000),
  state jsonb not null default '{}'::jsonb check (octet_length(state::text) <= 16000),
  jury jsonb not null default '[]'::jsonb check (jsonb_typeof(jury) = 'array' and jsonb_array_length(jury) <= 4),
  claimed_by uuid[] not null default '{}'::uuid[],
  rev bigint not null default 1 check (rev >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 days')
);
create index if not exists live_lobbies_host_idx on public.live_lobbies(host_id, created_at desc);
create index if not exists live_lobbies_guest_idx on public.live_lobbies(guest_id, created_at desc) where guest_id is not null;

create table if not exists public.friend_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alert_kind text not null default '' check (alert_kind in ('', 'omen', 'emergency', 'hex', 'parlour')),
  shelf_id uuid references public.shared_shelves(id) on delete set null,
  doorbell_from uuid references auth.users(id) on delete set null,
  doorbell_kind text not null default '' check (doorbell_kind in ('', 'ring', 'wave-back', 'fuss', 'treat', 'help')),
  doorbell_pet text not null default '' check (char_length(doorbell_pet) <= 100),
  doorbell_at timestamptz,
  seen_at timestamptz not null default now()
);

create table if not exists private.live_rate_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists live_rate_events_idx on private.live_rate_events(user_id, at);

alter table public.shared_shelves enable row level security;
alter table public.shared_shelf_members enable row level security;
alter table public.shared_shelf_slots enable row level security;
alter table public.shared_shelf_vigils enable row level security;
alter table public.live_lobbies enable row level security;
alter table public.friend_presence enable row level security;
alter table private.live_rate_events enable row level security;

revoke all on table
  public.shared_shelves,
  public.shared_shelf_members,
  public.shared_shelf_slots,
  public.shared_shelf_vigils,
  public.live_lobbies,
  public.friend_presence,
  private.live_rate_events
from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Private helpers
-- ---------------------------------------------------------------------------

create or replace function private.live_rate(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('live-rate:' || p_user::text, 0));
  delete from private.live_rate_events where user_id = p_user and at < now() - interval '1 hour';
  if (select count(*) from private.live_rate_events where user_id = p_user and at > now() - interval '10 minutes') >= 240 then
    perform private.refuse('rate_limited');
  end if;
  insert into private.live_rate_events(user_id) values (p_user);
end $$;

create or replace function private.live_new_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  c text;
  tries int := 0;
begin
  loop
    tries := tries + 1;
    c := private.new_friend_code();
    if not exists (select 1 from public.shared_shelves where invite_code = c)
       and not exists (select 1 from public.live_lobbies where invite_code = c) then
      return c;
    end if;
    if tries > 20 then perform private.refuse('rate_limited'); end if;
  end loop;
end $$;

create or replace function private.live_clean_code(p_code text) returns text
language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

create or replace function private.live_touch_presence(p_user uuid, p_alert text default '', p_shelf uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_alert text := case when p_alert in ('', 'omen', 'emergency', 'hex', 'parlour') then p_alert else '' end;
  v_shelf uuid := null;
begin
  if private.dnd_on(p_user) then
    return;
  end if;
  if p_shelf is not null and exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = p_user) then
    v_shelf := p_shelf;
  end if;
  insert into public.friend_presence(user_id, alert_kind, shelf_id, seen_at)
  values (p_user, v_alert, v_shelf, now())
  on conflict (user_id) do update
    set alert_kind = excluded.alert_kind,
        shelf_id = excluded.shelf_id,
        seen_at = now();
end $$;

create or replace function private.live_ensure_friends(a uuid, b uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if a is null or b is null or a = b then return; end if;
  if private.blocked_either(a, b) then perform private.refuse('blocked'); end if;
  if exists (
    select 1 from public.friendships
    where (requester = a and addressee = b) or (requester = b and addressee = a)
  ) then
    update public.friendships set status = 'accepted'
    where ((requester = a and addressee = b) or (requester = b and addressee = a))
      and status <> 'accepted';
  else
    insert into public.friendships(requester, addressee, status) values (a, b, 'accepted');
  end if;
end $$;

create or replace function private.live_windows(uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', f.other_id,
    'name', private.name_of(f.other_id),
    'online', (p.seen_at is not null and p.seen_at > now() - interval '2 minutes' and not private.dnd_on(f.other_id)),
    'dnd', private.dnd_on(f.other_id),
    'alert_kind', case when private.dnd_on(f.other_id) then '' else coalesce(p.alert_kind, '') end,
    'in_parlour', (p.shelf_id is not null and p.seen_at is not null and p.seen_at > now() - interval '2 minutes' and not private.dnd_on(f.other_id))
  )), '[]'::jsonb)
  from (
    select case when requester = uid then addressee else requester end as other_id
    from public.friendships
    where status = 'accepted' and (requester = uid or addressee = uid)
  ) f
  left join public.friend_presence p on p.user_id = f.other_id
  where not private.blocked_either(uid, f.other_id);
$$;

create or replace function private.live_lobby_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id,
    'invite_code', l.invite_code,
    'host_id', l.host_id,
    'host_name', private.name_of(l.host_id),
    'guest_id', l.guest_id,
    'guest_name', case when l.guest_id is null then '' else private.name_of(l.guest_id) end,
    'shelf_id', l.shelf_id,
    'mode', l.mode,
    'status', l.status,
    'seed', l.seed,
    'host_pet', l.host_pet,
    'guest_pet', l.guest_pet,
    'state', l.state,
    'jury', l.jury,
    'claimed_by', to_jsonb(l.claimed_by),
    'rev', l.rev,
    'created_at', l.created_at,
    'updated_at', l.updated_at,
    'expires_at', l.expires_at
  )
  from public.live_lobbies l
  where l.id = p_id;
$$;

create or replace function private.live_on_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.shared_shelf_slots sl
  using public.shared_shelves s
  where sl.shelf_id = s.id
    and ((s.founder = new.blocker and sl.owner_id = new.blocked)
      or (s.founder = new.blocked and sl.owner_id = new.blocker));
  delete from public.shared_shelf_members m
  using public.shared_shelves s
  where m.shelf_id = s.id
    and ((s.founder = new.blocker and m.user_id = new.blocked)
      or (s.founder = new.blocked and m.user_id = new.blocker));
  update public.friend_presence set doorbell_from = null, doorbell_kind = '', doorbell_pet = '', doorbell_at = null
  where (user_id = new.blocker and doorbell_from = new.blocked)
     or (user_id = new.blocked and doorbell_from = new.blocker);
  update public.live_lobbies set status = 'closed', updated_at = now()
  where status in ('open', 'active')
    and ((host_id = new.blocker and guest_id = new.blocked)
      or (host_id = new.blocked and guest_id = new.blocker));
  return new;
end $$;
create or replace trigger live_on_block after insert on public.blocks for each row execute function private.live_on_block();

revoke all on function
  private.live_rate(uuid),
  private.live_new_code(),
  private.live_clean_code(text),
  private.live_touch_presence(uuid, text, uuid),
  private.live_ensure_friends(uuid, uuid),
  private.live_windows(uuid),
  private.live_lobby_json(uuid),
  private.live_on_block()
from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Shared Parlour Shelf & Presence RPCs
-- ---------------------------------------------------------------------------

create or replace function public.presence_ping(p_alert text default '', p_shelf uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_dnd boolean := private.dnd_on(uid);
  v_bell jsonb := null;
  p public.friend_presence%rowtype;
begin
  perform private.live_rate(uid);
  perform private.live_touch_presence(uid, coalesce(p_alert, ''), p_shelf);
  if not v_dnd then
    select * into p from public.friend_presence where user_id = uid for update;
    if found and p.doorbell_from is not null and p.doorbell_at > now() - interval '45 seconds'
       and not private.blocked_either(uid, p.doorbell_from) then
      v_bell := jsonb_build_object(
        'from', p.doorbell_from,
        'name', private.name_of(p.doorbell_from),
        'kind', p.doorbell_kind,
        'pet_id', p.doorbell_pet,
        'at', p.doorbell_at
      );
      update public.friend_presence set doorbell_from = null, doorbell_kind = '', doorbell_pet = '', doorbell_at = null where user_id = uid;
    end if;
  end if;
  return jsonb_build_object('dnd', v_dnd, 'doorbell', v_bell, 'windows', private.live_windows(uid));
end $$;

create or replace function public.shared_shelf_get(p_shelf uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  s public.shared_shelves%rowtype;
begin
  if p_shelf is null then perform private.refuse('not_found'); end if;
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  select * into s from public.shared_shelves where id = p_shelf;
  if not found then perform private.refuse('not_found'); end if;
  update public.shared_shelf_members set last_seen_at = now() where shelf_id = p_shelf and user_id = uid;
  return jsonb_build_object(
    'id', s.id,
    'founder', s.founder,
    'coven_id', s.coven_id,
    'name_a', s.name_a,
    'name_b', s.name_b,
    'invite_code', s.invite_code,
    'room_decor', s.room_decor,
    'rev', s.rev,
    'last_care_by', s.last_care_by,
    'last_care_at', s.last_care_at,
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', m.user_id,
        'name', private.name_of(m.user_id),
        'role', m.role,
        'last_seen_at', m.last_seen_at
      ) order by m.joined_at, m.user_id)
      from public.shared_shelf_members m
      where m.shelf_id = s.id
    ), '[]'::jsonb),
    'slots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', sl.slot,
        'owner_id', sl.owner_id,
        'owner_name', private.name_of(sl.owner_id),
        'item_kind', sl.item_kind,
        'item_id', sl.item_id,
        'payload', sl.payload,
        'food', sl.food,
        'fuss', sl.fuss,
        'clean', sl.clean,
        'prop_state', sl.prop_state,
        'cared_at', sl.cared_at
      ) order by sl.slot)
      from public.shared_shelf_slots sl
      where sl.shelf_id = s.id
    ), '[]'::jsonb),
    'vigils', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', v.id,
        'shelf_id', v.shelf_id,
        'first_user', v.first_user,
        'second_user', v.second_user,
        'souls', v.souls,
        'claimed_by', to_jsonb(v.claimed_by),
        'created_at', v.created_at
      ) order by v.created_at desc)
      from (select * from public.shared_shelf_vigils where shelf_id = s.id and created_at > now() - interval '2 days' order by created_at desc limit 8) v
    ), '[]'::jsonb)
  );
end $$;

create or replace function public.shared_shelf_overview() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
begin
  perform private.live_rate(uid);
  perform private.live_touch_presence(uid, '', null);
  delete from public.shared_shelf_vigils where created_at < now() - interval '14 days';
  delete from public.live_lobbies where expires_at < now() - interval '14 days';
  return jsonb_build_object(
    'shelves', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'name_a', s.name_a,
        'name_b', s.name_b,
        'invite_code', s.invite_code,
        'coven_id', s.coven_id,
        'rev', s.rev,
        'member_count', (select count(*)::int from public.shared_shelf_members m2 where m2.shelf_id = s.id),
        'updated_at', s.updated_at
      ) order by s.updated_at desc)
      from public.shared_shelves s
      join public.shared_shelf_members m on m.shelf_id = s.id and m.user_id = uid
    ), '[]'::jsonb),
    'lobbies', coalesce((
      select jsonb_agg(private.live_lobby_json(l.id) order by l.updated_at desc)
      from (
        select id, updated_at from public.live_lobbies
        where expires_at > now() and status in ('open', 'active', 'finished')
          and (host_id = uid or guest_id = uid
            or exists (
              select 1 from public.friendships f
              where status = 'accepted' and ((f.requester = uid and f.addressee = host_id) or (f.addressee = uid and f.requester = host_id))
            ))
          and not private.blocked_either(uid, host_id)
        order by updated_at desc limit 12
      ) l
    ), '[]'::jsonb),
    'windows', private.live_windows(uid)
  );
end $$;

create or replace function public.shared_shelf_create(p_name_a text, p_name_b text, p_coven uuid default null, p_decor text default 'aubergine') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_a text := coalesce(p_name_a, 'velvet');
  v_b text := coalesce(p_name_b, 'parlour');
  v_decor text := coalesce(p_decor, 'aubergine');
  v_id uuid;
  v_is_coven boolean := false;
  v_member uuid;
begin
  perform private.live_rate(uid);
  if v_a !~ '^[a-z0-9-]{1,24}$' or v_b !~ '^[a-z0-9-]{1,24}$' or v_decor !~ '^[a-z0-9-]{1,24}$' then
    perform private.refuse('bad_shelf');
  end if;
  if p_coven is not null and to_regclass('public.coven_members') is not null then
    execute 'select exists(select 1 from public.coven_members where coven_id = $1 and user_id = $2)' into v_is_coven using p_coven, uid;
    if not v_is_coven then perform private.refuse('not_member'); end if;
    select id into v_id from public.shared_shelves where coven_id = p_coven limit 1;
    if v_id is not null then
      insert into public.shared_shelf_members(shelf_id, user_id, role) values (v_id, uid, 'member') on conflict do nothing;
      return public.shared_shelf_get(v_id);
    end if;
  end if;
  if (select count(*) from public.shared_shelf_members where user_id = uid) >= 3 then
    perform private.refuse('too_many_shelves');
  end if;
  insert into public.shared_shelves(founder, coven_id, name_a, name_b, invite_code, room_decor)
  values (uid, case when v_is_coven then p_coven else null end, v_a, v_b, private.live_new_code(), v_decor)
  returning id into v_id;
  insert into public.shared_shelf_members(shelf_id, user_id, role) values (v_id, uid, 'founder');
  if v_is_coven then
    for v_member in
      execute 'select user_id from public.coven_members where coven_id = $1 and user_id <> $2 order by joined_at limit 5'
      using p_coven, uid
    loop
      if not private.blocked_either(uid, v_member)
         and (select count(*) from public.shared_shelf_members where user_id = v_member) < 3 then
        insert into public.shared_shelf_members(shelf_id, user_id, role) values (v_id, v_member, 'member') on conflict do nothing;
      end if;
    end loop;
  end if;
  return public.shared_shelf_get(v_id);
end $$;

create or replace function public.shared_shelf_invite_friend(p_shelf uuid, p_friend uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
begin
  perform private.live_rate(uid);
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  perform private.require_friend(uid, p_friend, true);
  if exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = p_friend) then
    return public.shared_shelf_get(p_shelf);
  end if;
  if (select count(*) from public.shared_shelf_members where shelf_id = p_shelf) >= 6 then
    perform private.refuse('room_full');
  end if;
  if (select count(*) from public.shared_shelf_members where user_id = p_friend) >= 3 then
    perform private.refuse('too_many_shelves');
  end if;
  insert into public.shared_shelf_members(shelf_id, user_id, role) values (p_shelf, p_friend, 'member');
  update public.shared_shelves set rev = rev + 1, updated_at = now() where id = p_shelf;
  return public.shared_shelf_get(p_shelf);
end $$;

create or replace function public.shared_shelf_join_by_code(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_code text := private.live_clean_code(p_code);
  s public.shared_shelves%rowtype;
  l public.live_lobbies%rowtype;
begin
  perform private.live_rate(uid);
  if v_code !~ '^[A-HJKMNP-Z2-9]{8}$' then perform private.refuse('bad_code'); end if;
  select * into s from public.shared_shelves where invite_code = v_code;
  if found then
    if s.founder <> uid then
      if private.blocked_either(uid, s.founder) then perform private.refuse('blocked'); end if;
      if private.dnd_on(s.founder) then perform private.refuse('dnd'); end if;
      perform private.live_ensure_friends(s.founder, uid);
    end if;
    if not exists (select 1 from public.shared_shelf_members where shelf_id = s.id and user_id = uid) then
      if (select count(*) from public.shared_shelf_members where shelf_id = s.id) >= 6 then perform private.refuse('room_full'); end if;
      if (select count(*) from public.shared_shelf_members where user_id = uid) >= 3 then perform private.refuse('too_many_shelves'); end if;
      insert into public.shared_shelf_members(shelf_id, user_id, role) values (s.id, uid, 'member');
      update public.shared_shelves set rev = rev + 1, updated_at = now() where id = s.id;
    end if;
    return jsonb_build_object('kind', 'shelf', 'shelf', public.shared_shelf_get(s.id));
  end if;
  select * into l from public.live_lobbies where invite_code = v_code and expires_at > now() and status in ('open', 'active');
  if found then
    if l.host_id <> uid then
      if private.blocked_either(uid, l.host_id) then perform private.refuse('blocked'); end if;
      if private.dnd_on(l.host_id) then perform private.refuse('dnd'); end if;
      perform private.live_ensure_friends(l.host_id, uid);
    end if;
    return jsonb_build_object('kind', 'lobby', 'lobby', private.live_lobby_json(l.id));
  end if;
  perform private.refuse('not_found');
end $$;

create or replace function public.shared_shelf_place(
  p_shelf uuid, p_base_rev bigint, p_slot integer, p_kind text, p_item_id text, p_payload jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  s public.shared_shelves%rowtype;
  occ public.shared_shelf_slots%rowtype;
  v_has_self boolean;
begin
  perform private.live_rate(uid);
  if p_slot is null or p_slot not between 0 and 11 or p_kind not in ('pet', 'prop')
     or p_item_id is null or p_item_id !~ '^[a-zA-Z0-9_-]{1,100}$'
     or p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 150000 then
    perform private.refuse('bad_slot');
  end if;
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  select * into s from public.shared_shelves where id = p_shelf for update;
  if not found then perform private.refuse('not_found'); end if;
  if p_base_rev > 0 and s.rev <> p_base_rev then
    return jsonb_build_object('ok', false, 'conflict', true, 'shelf', public.shared_shelf_get(p_shelf));
  end if;
  select * into occ from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_slot;
  if found and occ.owner_id <> uid then
    perform private.refuse('slot_taken');
  end if;
  select exists(select 1 from public.shared_shelf_slots where shelf_id = p_shelf and owner_id = uid and item_kind = p_kind and item_id = p_item_id) into v_has_self;
  if not v_has_self and (select count(*) from public.shared_shelf_slots where shelf_id = p_shelf and owner_id = uid and item_kind = p_kind) >= 2 then
    perform private.refuse('limit_reached');
  end if;
  delete from public.shared_shelf_slots where shelf_id = p_shelf and owner_id = uid and item_kind = p_kind and item_id = p_item_id;
  delete from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_slot and owner_id = uid;
  insert into public.shared_shelf_slots(shelf_id, slot, owner_id, item_kind, item_id, payload)
  values (p_shelf, p_slot, uid, p_kind, p_item_id, p_payload);
  update public.shared_shelves set rev = rev + 1, updated_at = now() where id = p_shelf;
  return jsonb_build_object('ok', true, 'shelf', public.shared_shelf_get(p_shelf));
end $$;

create or replace function public.shared_shelf_move_or_remove(
  p_shelf uuid, p_base_rev bigint, p_from_slot integer, p_to_slot integer default -1
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  s public.shared_shelves%rowtype;
  src public.shared_shelf_slots%rowtype;
  dst public.shared_shelf_slots%rowtype;
begin
  perform private.live_rate(uid);
  if p_from_slot is null or p_from_slot not between 0 and 11 or p_to_slot is null or p_to_slot not between -1 and 11 then
    perform private.refuse('bad_slot');
  end if;
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  select * into s from public.shared_shelves where id = p_shelf for update;
  if not found then perform private.refuse('not_found'); end if;
  if p_base_rev > 0 and s.rev <> p_base_rev then
    return jsonb_build_object('ok', false, 'conflict', true, 'shelf', public.shared_shelf_get(p_shelf));
  end if;
  select * into src from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_from_slot;
  if not found then perform private.refuse('not_found'); end if;
  if p_to_slot = -1 then
    if src.owner_id <> uid and s.founder <> uid then perform private.refuse('not_owner'); end if;
    delete from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_from_slot;
  elsif p_to_slot <> p_from_slot then
    select * into dst from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_to_slot;
    if found then
      delete from public.shared_shelf_slots where shelf_id = p_shelf and slot in (p_from_slot, p_to_slot);
      insert into public.shared_shelf_slots(shelf_id, slot, owner_id, item_kind, item_id, payload, food, fuss, clean, prop_state, cared_at)
      values
        (p_shelf, p_to_slot, src.owner_id, src.item_kind, src.item_id, src.payload, src.food, src.fuss, src.clean, src.prop_state, src.cared_at),
        (p_shelf, p_from_slot, dst.owner_id, dst.item_kind, dst.item_id, dst.payload, dst.food, dst.fuss, dst.clean, dst.prop_state, dst.cared_at);
    else
      update public.shared_shelf_slots set slot = p_to_slot where shelf_id = p_shelf and slot = p_from_slot;
    end if;
  end if;
  update public.shared_shelves set rev = rev + 1, updated_at = now() where id = p_shelf;
  return jsonb_build_object('ok', true, 'shelf', public.shared_shelf_get(p_shelf));
end $$;

create or replace function public.shared_shelf_act(p_shelf uuid, p_slot integer, p_action text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  s public.shared_shelves%rowtype;
  sl public.shared_shelf_slots%rowtype;
  v_vigil jsonb := null;
  v_row public.shared_shelf_vigils%rowtype;
begin
  perform private.live_rate(uid);
  if p_slot is null or p_slot not between 0 and 11 or p_action not in ('food', 'fuss', 'clean', 'prop') then
    perform private.refuse('bad_action');
  end if;
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  select * into s from public.shared_shelves where id = p_shelf for update;
  select * into sl from public.shared_shelf_slots where shelf_id = p_shelf and slot = p_slot for update;
  if not found then perform private.refuse('not_found'); end if;
  if p_action = 'prop' then
    if sl.item_kind <> 'prop' then perform private.refuse('bad_action'); end if;
    update public.shared_shelf_slots set prop_state = (prop_state + 1) % 3, cared_at = now()
    where shelf_id = p_shelf and slot = p_slot returning * into sl;
  else
    if sl.item_kind <> 'pet' then perform private.refuse('bad_action'); end if;
    update public.shared_shelf_slots
    set food = case when p_action = 'food' then least(100, food + 28) else food end,
        fuss = case when p_action = 'fuss' then least(100, fuss + 28) else fuss end,
        clean = case when p_action = 'clean' then least(100, clean + 28) else clean end,
        cared_at = now()
    where shelf_id = p_shelf and slot = p_slot returning * into sl;
  end if;

  if s.last_care_by is not null and s.last_care_by <> uid
     and s.last_care_at is not null and s.last_care_at > now() - interval '45 seconds'
     and not exists (select 1 from public.shared_shelf_vigils where shelf_id = p_shelf and created_at > now() - interval '45 seconds')
     and (select count(*) from public.shared_shelf_vigils where shelf_id = p_shelf and created_at > date_trunc('day', now())) < 6 then
    insert into public.shared_shelf_vigils(shelf_id, first_user, second_user, souls)
    values (p_shelf, s.last_care_by, uid, 8)
    returning * into v_row;
    if not private.blocked_either(s.last_care_by, uid) then
      perform private.bump_friendship(s.last_care_by, uid, 'visit');
    end if;
    v_vigil := jsonb_build_object(
      'id', v_row.id,
      'shelf_id', v_row.shelf_id,
      'first_user', v_row.first_user,
      'second_user', v_row.second_user,
      'souls', v_row.souls,
      'claimed_by', to_jsonb(v_row.claimed_by),
      'created_at', v_row.created_at
    );
  end if;

  update public.shared_shelves set rev = rev + 1, last_care_by = uid, last_care_at = now(), updated_at = now()
  where id = p_shelf returning * into s;

  return jsonb_build_object(
    'ok', true,
    'rev', s.rev,
    'slot_row', jsonb_build_object(
      'slot', sl.slot, 'owner_id', sl.owner_id, 'owner_name', private.name_of(sl.owner_id),
      'item_kind', sl.item_kind, 'item_id', sl.item_id, 'payload', sl.payload,
      'food', sl.food, 'fuss', sl.fuss, 'clean', sl.clean, 'prop_state', sl.prop_state, 'cared_at', sl.cared_at
    ),
    'vigil', v_vigil
  );
end $$;

create or replace function public.shared_shelf_claim_vigil(p_vigil uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v public.shared_shelf_vigils%rowtype;
begin
  perform private.live_rate(uid);
  if p_vigil is null then perform private.refuse('not_found'); end if;
  select * into v from public.shared_shelf_vigils where id = p_vigil for update;
  if not found then perform private.refuse('not_found'); end if;
  if not exists (select 1 from public.shared_shelf_members where shelf_id = v.shelf_id and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  if uid = any(v.claimed_by) then
    return jsonb_build_object('claimed', false, 'vigil_id', v.id, 'souls', 0);
  end if;
  update public.shared_shelf_vigils set claimed_by = array_append(claimed_by, uid) where id = v.id;
  return jsonb_build_object('claimed', true, 'vigil_id', v.id, 'souls', v.souls);
end $$;

create or replace function public.shared_shelf_leave(p_shelf uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_next uuid;
  v_founder uuid;
begin
  if not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  select founder into v_founder from public.shared_shelves where id = p_shelf for update;
  delete from public.shared_shelf_slots where shelf_id = p_shelf and owner_id = uid;
  delete from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid;
  select user_id into v_next from public.shared_shelf_members where shelf_id = p_shelf order by joined_at, user_id limit 1;
  if v_next is null then
    delete from public.shared_shelves where id = p_shelf;
  else
    if v_founder = uid then
      update public.shared_shelves set founder = v_next, rev = rev + 1, updated_at = now() where id = p_shelf;
      update public.shared_shelf_members set role = 'founder' where shelf_id = p_shelf and user_id = v_next;
    else
      update public.shared_shelves set rev = rev + 1, updated_at = now() where id = p_shelf;
    end if;
  end if;
  return true;
end $$;

create or replace function public.doorbell_ring(p_host uuid, p_kind text, p_pet_id text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
begin
  perform private.live_rate(uid);
  if p_kind not in ('ring', 'wave-back', 'fuss', 'treat', 'help') then perform private.refuse('bad_action'); end if;
  perform private.require_friend(uid, p_host, true);
  insert into public.friend_presence(user_id, doorbell_from, doorbell_kind, doorbell_pet, doorbell_at, seen_at)
  values (p_host, uid, p_kind, left(coalesce(p_pet_id, ''), 100), now(), now())
  on conflict (user_id) do update
    set doorbell_from = uid,
        doorbell_kind = excluded.doorbell_kind,
        doorbell_pet = excluded.doorbell_pet,
        doorbell_at = now();
  perform private.bump_friendship(uid, p_host, 'wave');
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------
-- Live Synchronous 2-Player Lobbies RPCs
-- ---------------------------------------------------------------------------

create or replace function public.live_lobby_open(
  p_mode text, p_pet jsonb, p_friend uuid default null, p_shelf uuid default null, p_seed integer default 4242
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_id uuid;
  v_seed integer := abs(coalesce(p_seed, 4242)) % 2147483647;
  v_state jsonb;
begin
  perform private.live_rate(uid);
  if p_mode not in ('seance_coop', 'seance_vs', 'court_live', 'outing_joint') then perform private.refuse('bad_mode'); end if;
  if p_pet is null or jsonb_typeof(p_pet) <> 'object' or octet_length(p_pet::text) > 150000 then perform private.refuse('bad_pet'); end if;
  if p_friend is not null then perform private.require_friend(uid, p_friend, true); end if;
  if p_shelf is not null and not exists (select 1 from public.shared_shelf_members where shelf_id = p_shelf and user_id = uid) then
    perform private.refuse('not_member');
  end if;
  v_state := case p_mode
    when 'seance_coop' then jsonb_build_object('round', 1, 'step', 0, 'turn', 'host', 'notes', jsonb_build_array(v_seed % 4, (v_seed / 3 + 1) % 4, (v_seed / 7 + 2) % 4), 'misses', 0, 'winner', '')
    when 'seance_vs' then jsonb_build_object('round', 1, 'step', 0, 'turn', 'host', 'host_score', 0, 'guest_score', 0, 'notes', jsonb_build_array(v_seed % 4, (v_seed / 5 + 1) % 4, (v_seed / 9 + 2) % 4), 'winner', '')
    when 'court_live' then jsonb_build_object('round', 1, 'turn', 'host', 'clues', '[]'::jsonb, 'objections', 0, 'ratings', 58, 'camera', 'wide', 'winner', '')
    else jsonb_build_object('stop', 0, 'votes', '{}'::jsonb, 'stops', '[]'::jsonb, 'curio_idx', v_seed % 4)
  end;
  insert into public.live_lobbies(invite_code, host_id, guest_id, shelf_id, mode, status, seed, host_pet, state)
  values (private.live_new_code(), uid, null, p_shelf, p_mode, 'open', v_seed, p_pet, v_state)
  returning id into v_id;
  return private.live_lobby_json(v_id);
end $$;

create or replace function public.live_lobby_get(p_lobby uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  l public.live_lobbies%rowtype;
begin
  select * into l from public.live_lobbies where id = p_lobby;
  if not found then perform private.refuse('not_found'); end if;
  if l.host_id <> uid and l.guest_id <> uid
     and not exists (select 1 from jsonb_array_elements(l.jury) j where j->>'user_id' = uid::text)
     and not private.are_friends(uid, l.host_id) then
    perform private.refuse('not_allowed');
  end if;
  if private.blocked_either(uid, l.host_id) then perform private.refuse('blocked'); end if;
  return private.live_lobby_json(l.id);
end $$;

create or replace function public.live_lobby_join(p_code_or_id text, p_role text default 'guest', p_pet jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  v_raw text := coalesce(p_code_or_id, '');
  v_code text := private.live_clean_code(v_raw);
  l public.live_lobbies%rowtype;
  v_jury jsonb;
begin
  perform private.live_rate(uid);
  if p_role not in ('guest', 'jury') then perform private.refuse('bad_role'); end if;
  if v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select * into l from public.live_lobbies where id = v_raw::uuid for update;
  else
    select * into l from public.live_lobbies where invite_code = v_code for update;
  end if;
  if not found or l.expires_at < now() or l.status = 'closed' then perform private.refuse('not_found'); end if;
  if l.host_id <> uid then
    if private.blocked_either(uid, l.host_id) then perform private.refuse('blocked'); end if;
    if private.dnd_on(l.host_id) then perform private.refuse('dnd'); end if;
    perform private.live_ensure_friends(l.host_id, uid);
  end if;
  if p_role = 'guest' then
    if l.host_id = uid then return private.live_lobby_json(l.id); end if;
    if l.guest_id is not null and l.guest_id <> uid then perform private.refuse('room_full'); end if;
    if p_pet is null or jsonb_typeof(p_pet) <> 'object' or octet_length(p_pet::text) > 150000 then perform private.refuse('bad_pet'); end if;
    update public.live_lobbies
    set guest_id = uid, guest_pet = p_pet, status = case when status = 'open' then 'active' else status end, rev = rev + 1, updated_at = now()
    where id = l.id;
  else
    if l.mode <> 'court_live' then perform private.refuse('bad_role'); end if;
    v_jury := coalesce(l.jury, '[]'::jsonb);
    if not exists (select 1 from jsonb_array_elements(v_jury) j where j->>'user_id' = uid::text) then
      if jsonb_array_length(v_jury) >= 4 then perform private.refuse('jury_full'); end if;
      v_jury := v_jury || jsonb_build_array(jsonb_build_object('user_id', uid::text, 'name', private.name_of(uid), 'vote', '', 'reaction', ''));
      update public.live_lobbies set jury = v_jury, rev = rev + 1, updated_at = now() where id = l.id;
    end if;
  end if;
  return private.live_lobby_json(l.id);
end $$;

create or replace function public.live_lobby_step(p_lobby uuid, p_action text, p_value integer default 0, p_reaction text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  l public.live_lobbies%rowtype;
  st jsonb;
  v_role text;
  v_round int;
  v_step int;
  v_notes jsonb;
  v_expected int;
  v_turn text;
  v_ratings int;
  v_clues jsonb;
  v_jury jsonb;
  v_votes jsonb;
  v_stop int;
  v_stops jsonb;
  v_p_votes int := 0;
  v_d_votes int := 0;
begin
  perform private.live_rate(uid);
  select * into l from public.live_lobbies where id = p_lobby for update;
  if not found or l.expires_at < now() then perform private.refuse('not_found'); end if;
  if l.status = 'finished' or l.status = 'closed' then return private.live_lobby_json(l.id); end if;
  if uid = l.host_id then v_role := 'host';
  elsif uid = l.guest_id then v_role := 'guest';
  elsif exists (select 1 from jsonb_array_elements(l.jury) j where j->>'user_id' = uid::text) then v_role := 'jury';
  else perform private.refuse('not_member');
  end if;

  st := l.state;
  if l.mode = 'seance_coop' then
    if v_role = 'jury' then perform private.refuse('bad_action'); end if;
    v_notes := coalesce(st->'notes', '[0,1,2]'::jsonb);
    v_step := coalesce((st->>'step')::int, 0);
    v_round := coalesce((st->>'round')::int, 1);
    if p_action = 'candle' and p_value between 0 and 3 then
      v_expected := (v_notes->>least(v_step, jsonb_array_length(v_notes) - 1))::int;
      if p_value = v_expected then
        v_step := v_step + 1;
        if v_step >= jsonb_array_length(v_notes) then
          if v_round >= 3 then
            st := st || jsonb_build_object('round', v_round, 'step', v_step, 'winner', 'both');
            update public.live_lobbies set state = st, status = 'finished', rev = rev + 1, updated_at = now() where id = l.id;
            return private.live_lobby_json(l.id);
          end if;
          v_round := v_round + 1;
          v_step := 0;
          v_notes := v_notes || jsonb_build_array((l.seed + v_round * 3 + v_step) % 4);
        end if;
        v_turn := case when (v_step % 2 = 0) then 'host' else 'guest' end;
        st := st || jsonb_build_object('round', v_round, 'step', v_step, 'turn', v_turn, 'notes', v_notes);
      else
        st := st || jsonb_build_object('misses', coalesce((st->>'misses')::int, 0) + 1);
      end if;
    end if;
  elsif l.mode = 'seance_vs' then
    if v_role = 'jury' then perform private.refuse('bad_action'); end if;
    if p_action = 'candle' and p_value between 0 and 3 then
      if v_role = 'host' then
        st := st || jsonb_build_object('host_score', coalesce((st->>'host_score')::int, 0) + 1, 'step', coalesce((st->>'step')::int, 0) + 1, 'turn', 'guest');
      else
        st := st || jsonb_build_object('guest_score', coalesce((st->>'guest_score')::int, 0) + 1, 'step', coalesce((st->>'step')::int, 0) + 1, 'turn', 'host');
      end if;
      if coalesce((st->>'step')::int, 0) >= 6 then
        st := st || jsonb_build_object('winner', case when coalesce((st->>'host_score')::int, 0) >= coalesce((st->>'guest_score')::int, 0) then 'host' else 'guest' end);
        update public.live_lobbies set state = st, status = 'finished', rev = rev + 1, updated_at = now() where id = l.id;
        return private.live_lobby_json(l.id);
      end if;
    elsif p_action = 'miss' then
      st := st || jsonb_build_object('winner', case when v_role = 'host' then 'guest' else 'host' end);
      update public.live_lobbies set state = st, status = 'finished', rev = rev + 1, updated_at = now() where id = l.id;
      return private.live_lobby_json(l.id);
    end if;
  elsif l.mode = 'court_live' then
    v_ratings := coalesce((st->>'ratings')::int, 58);
    v_clues := coalesce(st->'clues', '[]'::jsonb);
    v_jury := coalesce(l.jury, '[]'::jsonb);
    if p_action = 'clue' and v_role in ('host', 'guest') and p_value between 0 and 5 then
      v_clues := v_clues || jsonb_build_array(jsonb_build_object('by', v_role, 'clue', p_value));
      st := st || jsonb_build_object(
        'clues', v_clues,
        'ratings', least(100, v_ratings + 6),
        'turn', case when v_role = 'host' then 'guest' else 'host' end,
        'camera', case when v_role = 'host' then 'closeup-p' else 'closeup-d' end
      );
    elsif p_action = 'object' and v_role in ('host', 'guest') then
      st := st || jsonb_build_object(
        'objections', coalesce((st->>'objections')::int, 0) + 1,
        'ratings', least(100, v_ratings + 8),
        'camera', case when v_role = 'host' then 'closeup-p' else 'closeup-d' end
      );
    elsif p_action = 'jury' then
      if p_reaction in ('murmur', 'gasp', 'applause', 'gavel') then
        v_ratings := least(100, greatest(10, v_ratings + case p_reaction when 'murmur' then 2 when 'gasp' then 4 when 'applause' then 5 else -3 end));
      end if;
      if v_role = 'jury' then
        select coalesce(jsonb_agg(
          case when j->>'user_id' = uid::text
            then j || jsonb_build_object(
              'reaction', case when p_reaction in ('murmur', 'gasp', 'applause', 'gavel') then p_reaction else coalesce(j->>'reaction', '') end,
              'vote', case when p_value = 1 then 'plaintiff' when p_value = 2 then 'defendant' else coalesce(j->>'vote', '') end
            )
            else j
          end
        ), '[]'::jsonb) into v_jury from jsonb_array_elements(v_jury) j;
      end if;
      st := st || jsonb_build_object('ratings', v_ratings, 'camera', 'jury-pan');
      update public.live_lobbies set jury = v_jury, state = st, rev = rev + 1, updated_at = now() where id = l.id;
      return private.live_lobby_json(l.id);
    elsif p_action = 'verdict' and v_role in ('host', 'guest') then
      select count(*)::int into v_p_votes from jsonb_array_elements(v_jury) j where j->>'vote' = 'plaintiff';
      select count(*)::int into v_d_votes from jsonb_array_elements(v_jury) j where j->>'vote' = 'defendant';
      st := st || jsonb_build_object('winner', case when v_p_votes > v_d_votes then 'plaintiff' when v_d_votes > v_p_votes then 'defendant' else (case when v_ratings >= 65 then 'plaintiff' else 'defendant' end) end, 'camera', 'bench');
      update public.live_lobbies set state = st, status = 'finished', rev = rev + 1, updated_at = now() where id = l.id;
      return private.live_lobby_json(l.id);
    end if;
  elsif l.mode = 'outing_joint' then
    if v_role = 'jury' then perform private.refuse('bad_action'); end if;
    v_stop := coalesce((st->>'stop')::int, 0);
    v_votes := coalesce(st->'votes', '{}'::jsonb);
    v_stops := coalesce(st->'stops', '[]'::jsonb);
    if p_action = 'vote' and p_value between 0 and 2 then
      v_votes := v_votes || jsonb_build_object(v_role, p_value);
      if (v_votes ? 'host' and v_votes ? 'guest') or (l.guest_id is null and v_votes ? 'host') then
        v_stops := v_stops || jsonb_build_array(jsonb_build_object('stop', v_stop, 'choice', (v_votes->>'host')::int, 'guest_choice', coalesce((v_votes->>'guest')::int, (v_votes->>'host')::int)));
        v_stop := v_stop + 1;
        v_votes := '{}'::jsonb;
        st := st || jsonb_build_object('stop', v_stop, 'votes', v_votes, 'stops', v_stops);
        if v_stop >= 3 then
          update public.live_lobbies set state = st, status = 'finished', rev = rev + 1, updated_at = now() where id = l.id;
          return private.live_lobby_json(l.id);
        end if;
      else
        st := st || jsonb_build_object('votes', v_votes);
      end if;
    end if;
  end if;

  update public.live_lobbies set state = st, rev = rev + 1, updated_at = now() where id = l.id;
  return private.live_lobby_json(l.id);
end $$;

create or replace function public.live_lobby_claim(p_lobby uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  l public.live_lobbies%rowtype;
  v_is_jury boolean;
  v_souls int;
  v_curio int := -1;
begin
  perform private.live_rate(uid);
  select * into l from public.live_lobbies where id = p_lobby for update;
  if not found then perform private.refuse('not_found'); end if;
  if l.status <> 'finished' then perform private.refuse('not_finished'); end if;
  v_is_jury := exists (select 1 from jsonb_array_elements(l.jury) j where j->>'user_id' = uid::text);
  if uid <> l.host_id and l.guest_id is distinct from uid and not v_is_jury then
    perform private.refuse('not_member');
  end if;
  if uid = any(l.claimed_by) then
    return jsonb_build_object('claimed', false, 'lobby_id', l.id, 'souls', 0, 'curio_idx', -1);
  end if;
  v_souls := case when uid = l.host_id or uid = l.guest_id then 10 else 4 end;
  if l.mode = 'outing_joint' and (uid = l.host_id or uid = l.guest_id) then
    v_curio := coalesce((l.state->>'curio_idx')::int, 0);
  end if;
  update public.live_lobbies set claimed_by = array_append(claimed_by, uid) where id = l.id;
  return jsonb_build_object('claimed', true, 'lobby_id', l.id, 'souls', v_souls, 'curio_idx', v_curio);
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on function
  public.presence_ping(text, uuid),
  public.shared_shelf_overview(),
  public.shared_shelf_create(text, text, uuid, text),
  public.shared_shelf_invite_friend(uuid, uuid),
  public.shared_shelf_join_by_code(text),
  public.shared_shelf_get(uuid),
  public.shared_shelf_place(uuid, bigint, integer, text, text, jsonb),
  public.shared_shelf_move_or_remove(uuid, bigint, integer, integer),
  public.shared_shelf_act(uuid, integer, text),
  public.shared_shelf_claim_vigil(uuid),
  public.shared_shelf_leave(uuid),
  public.doorbell_ring(uuid, text, text),
  public.live_lobby_open(text, jsonb, uuid, uuid, integer),
  public.live_lobby_get(uuid),
  public.live_lobby_join(text, text, jsonb),
  public.live_lobby_step(uuid, text, integer, text),
  public.live_lobby_claim(uuid)
from public, anon, authenticated;

grant execute on function
  public.presence_ping(text, uuid),
  public.shared_shelf_overview(),
  public.shared_shelf_create(text, text, uuid, text),
  public.shared_shelf_invite_friend(uuid, uuid),
  public.shared_shelf_join_by_code(text),
  public.shared_shelf_get(uuid),
  public.shared_shelf_place(uuid, bigint, integer, text, text, jsonb),
  public.shared_shelf_move_or_remove(uuid, bigint, integer, integer),
  public.shared_shelf_act(uuid, integer, text),
  public.shared_shelf_claim_vigil(uuid),
  public.shared_shelf_leave(uuid),
  public.doorbell_ring(uuid, text, text),
  public.live_lobby_open(text, jsonb, uuid, uuid, integer),
  public.live_lobby_get(uuid),
  public.live_lobby_join(text, text, jsonb),
  public.live_lobby_step(uuid, text, integer, text),
  public.live_lobby_claim(uuid)
to authenticated;
