-- Ownership is independent of game saves. Never infer access from a client
-- snapshot, the tester menu, the return URL or the existence of a profile.
create table if not exists private.shelf_testers (
  player uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
create table if not exists private.shelf_orders (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references auth.users(id) on delete cascade,
  price text not null,
  cents integer not null check (cents > 0),
  created_at timestamptz not null default now(),
  session_id text unique,
  payment text unique,
  status text not null default 'open' check (status in ('open','processing','paid','revoked','failed'))
);
create index if not exists shelf_orders_player on private.shelf_orders (player,created_at desc);
alter table private.shelf_testers enable row level security;
alter table private.shelf_orders enable row level security;
revoke all on private.shelf_testers, private.shelf_orders from public,anon,authenticated;

create or replace function public.shelf_access() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select from private.shelf_testers where player=auth.uid()) then 'tester'
    when exists (select from private.shelf_orders where player=auth.uid() and status='paid') then 'paid'
    when exists (select from private.shelf_orders where player=auth.uid() and status='processing') then 'processing'
    else 'free' end
$$;
revoke all on function public.shelf_access() from public, anon;
grant execute on function public.shelf_access() to authenticated;

-- The server verifies the session with Auth and quotes the live Stripe price.
-- Serialize concurrent tabs, reuse a single order as Stripe's idempotency key.
create or replace function public.shelf_checkout(p_player uuid, p_price text, p_cents integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o private.shelf_orders;
begin
  perform 1 from auth.users where id=p_player and is_anonymous is false and email is not null for update;
  if not found then raise exception 'account_required'; end if;
  if exists(select from private.shelf_testers where player=p_player)
    or exists(select from private.shelf_orders where player=p_player and status in ('paid','processing'))
  then raise exception 'already_owned_or_pending'; end if;
  select * into o from private.shelf_orders
    where player=p_player and status='open' and created_at > now() - interval '65 minutes'
    order by created_at desc limit 1;
  if not found then
    insert into private.shelf_orders(player,price,cents) values(p_player,p_price,p_cents) returning * into o;
  elsif o.price <> p_price or o.cents <> p_cents then
    raise exception 'previous_checkout_active';
  end if;
  return jsonb_build_object('order',o.id,'session',o.session_id,
    'expires',floor(extract(epoch from o.created_at))::bigint + 3600);
end $$;

-- Bind to the actual Stripe session and price. Refunds and disputes take
-- precedence even if their webhook arrives before the completion webhook.
create or replace function public.shelf_receipt(p_order uuid,p_session text,p_price text,p_cents integer,p_payment text,p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare o private.shelf_orders;
begin
  select * into o from private.shelf_orders where id=p_order for update;
  if not found then return false; end if; -- deleted account
  if p_price is distinct from o.price or p_cents is distinct from o.cents or
    p_session is null or p_session !~ '^cs_live_' or
    (o.session_id is not null and p_session <> o.session_id) or
    (p_status in ('paid','revoked') and coalesce(p_payment,'') !~ '^pi_') or
    (o.payment is not null and o.payment is distinct from p_payment and p_status <> 'open')
    then raise exception 'receipt_mismatch'; end if;
  update private.shelf_orders set
    session_id=p_session, payment=coalesce(payment,p_payment),
    status=case when status='revoked' or p_status='revoked' then 'revoked'
      when status='paid' or p_status='paid' then 'paid'
      when status='failed' then 'failed'
      when p_status='open' then status else p_status end
  where id=o.id;
  return true;
end $$;
revoke all on function public.shelf_checkout(uuid,text,integer),
  public.shelf_receipt(uuid,text,text,integer,text,text) from public, anon, authenticated;
grant execute on function public.shelf_checkout(uuid,text,integer),
  public.shelf_receipt(uuid,text,text,integer,text,text) to service_role;
