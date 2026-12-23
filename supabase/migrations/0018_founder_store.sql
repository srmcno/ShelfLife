-- Existing 1.3 purchases are Style licenses. No new tester grants.
alter table private.shelf_orders add column if not exists sku text not null
  default 'style' check (sku in ('style', 'founder', 'upgrade'));

-- The same decision controls the quote and the locked order creation.
-- If a refunded base has a surviving upgrade, offer only the missing base.
-- A delayed upgrade never hides previously paid styles.
create or replace function private.shelf_license(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  with ownership as (
    select exists(select 1 from private.shelf_testers where player=p_player) as tester,
      count(*) filter(where status='paid' and sku='style') > 0 as style,
      count(*) filter(where status='paid' and sku='upgrade') > 0 as upgraded,
      count(*) filter(where status='paid' and sku='founder') > 0 as full_edition,
      count(*) filter(where status='processing') > 0 as pending
    from private.shelf_orders where player=p_player
  )
  select jsonb_build_object(
    'access', case when tester then 'tester'
      when full_edition or (style and upgraded) then 'founder'
      when style then 'paid'
      when pending then 'processing' else 'free' end,
    'processing',pending,
    'eligible', case
      when tester or full_edition or (style and upgraded) or pending then array[]::text[]
      when style then array['upgrade']
      when upgraded then array['style']
      else array['style','founder'] end
  ) from ownership
$$;
revoke all on function private.shelf_license(uuid) from public, anon, authenticated;

-- Caller can only read their own grant. The store RPCs below are server-only.
create or replace function public.shelf_access() returns text
language sql stable security definer set search_path = '' as $$
  select private.shelf_license(private.require_user())->>'access'
$$;
revoke all on function public.shelf_access() from public, anon;
grant execute on function public.shelf_access() to authenticated;

create or replace function public.shelf_store_state(p_player uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.shelf_license(p_player)
$$;

create or replace function public.shelf_start_order(p_player uuid,p_sku text,p_price text,p_cents integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o private.shelf_orders;
begin
  if p_sku is null or p_sku not in ('style','founder','upgrade')
     or coalesce(p_price,'') !~ '^price_[a-zA-Z0-9]+$'
     or p_cents is distinct from (case p_sku when 'style' then 499 when 'founder' then 999 when 'upgrade' then 500 end)
  then raise exception 'invalid_offer'; end if;

  perform private.lock_account(p_player);
  perform 1 from auth.users where id=p_player and is_anonymous is false and email is not null for update;
  if not found then raise exception 'account_required'; end if;
  if not ((private.shelf_license(p_player)->'eligible') ? p_sku)
  then raise exception 'already_owned_or_pending'; end if;

  -- The edge function never returns an unbound URL. Unbound reservations
  -- can be abandoned on a switch or when the creation window approaches.
  -- Bound sessions stay locked until Stripe confirms completion or expiry,
  -- even after an outage or delayed webhook.
  update private.shelf_orders set status='failed'
    where player=p_player and status='open' and session_id is null
      and (created_at < now()-interval '25 minutes' or sku<>p_sku or price<>p_price);
  select * into o from private.shelf_orders
    where player=p_player and status='open' order by created_at desc limit 1 for update;
  if not found then
    insert into private.shelf_orders(player,sku,price,cents)
      values(p_player,p_sku,p_price,p_cents) returning * into o;
  end if;
  return jsonb_build_object('order',o.id,'session',o.session_id,'sku',o.sku,
    'price',o.price,'cents',o.cents,'expires',floor(extract(epoch from o.created_at))::bigint + 3600);
end $$;

-- Keep the previous service endpoint safe during a rolling deployment.
create or replace function public.shelf_checkout(p_player uuid,p_price text,p_cents integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o jsonb;
begin
  o := public.shelf_start_order(p_player,'style',p_price,p_cents);
  if o->>'sku' <> 'style' or o->>'price' <> p_price then
    raise exception 'previous_checkout_active';
  end if;
  return o;
end $$;

create or replace function public.shelf_receipt(p_order uuid,p_session text,p_price text,p_cents integer,p_payment text,p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare o private.shelf_orders;
begin
  select * into o from private.shelf_orders where id=p_order;
  if not found then return false; end if;
  perform private.lock_account(o.player);
  select * into o from private.shelf_orders where id=p_order for update;
  if not found then return false; end if;

  if p_price is distinct from o.price or p_cents is distinct from o.cents or
    coalesce(p_session,'') !~ '^cs_live_[a-zA-Z0-9_]+$' or
    (o.session_id is not null and p_session <> o.session_id) or
    (p_payment is not null and p_payment !~ '^pi_[a-zA-Z0-9_]+$') or
    (p_status in ('paid','revoked') and p_payment is null) or
    (o.payment is not null and p_payment is not null and o.payment <> p_payment) or
    p_status is null or p_status not in ('open','paid','revoked','processing','failed')
  then raise exception 'receipt_mismatch'; end if;

  if p_status='open' and (o.status <> 'open' or not ((private.shelf_license(o.player)->'eligible') ? o.sku))
  then return false; end if;

  update private.shelf_orders set
    session_id=p_session,payment=coalesce(payment,p_payment),
    status=case when status='revoked' or p_status='revoked' then 'revoked'
      when status='paid' or p_status='paid' then 'paid'
      when status='failed' then 'failed'
      when p_status='open' then status else p_status end
  where id=o.id;
  return true;
end $$;
revoke all on function public.shelf_store_state(uuid), public.shelf_start_order(uuid,text,text,integer),
  public.shelf_checkout(uuid,text,integer), public.shelf_receipt(uuid,text,text,integer,text,text)
  from public, anon, authenticated;
grant execute on function public.shelf_store_state(uuid), public.shelf_start_order(uuid,text,text,integer),
  public.shelf_checkout(uuid,text,integer), public.shelf_receipt(uuid,text,text,integer,text,text)
  to service_role;

-- Never let deletion orphan a Stripe session that can still take payment.
-- Both order creation and receipt binding hold this lock. An unbound order
-- is safe to cascade because its Checkout URL has not left the server.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare player_id uuid := private.require_user();
begin
  perform private.lock_account(player_id);
  if exists (select from private.shelf_orders where player=player_id and status='processing')
  then raise exception 'payment_processing' using errcode='SL002'; end if;
  if exists (select from private.shelf_orders
      where player=player_id and status='open' and session_id is not null)
  then raise exception 'checkout_active' using errcode='SL001'; end if;
  delete from auth.users where id=player_id;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
