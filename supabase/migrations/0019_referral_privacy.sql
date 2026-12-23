create or replace function public.register_referral(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_user();
  code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  other uuid;
  refused text;
begin
  perform private.coven_rate(uid, 'referral', 10, interval '1 hour');
  if code ~ '^[A-HJKMNP-Z2-9]{8}$' then select user_id into other from public.profiles where friend_code = code; end if;
  -- Both directions of the same invitation contend for the same lock.
  -- A rejected attempt still counts against the caller's hourly allowance.
  if other is not null and other <> uid then perform private.friend_pair_lock(uid, other); end if;
  refused := case
    when other is null then 'not_found'
    when other = uid then 'self'
    when private.blocked_either(uid, other) then 'not_found'
    when exists (select 1 from public.referrals
                 where invitee = uid or (invitee = other and inviter = uid)) then 'already_referred'
    when not exists (select 1 from auth.users where id = uid and created_at > now() - interval '14 days') then 'not_new'
    when (select count(*) from public.referrals where inviter = other) >= 50 then 'too_many'
  end;
  if refused is not null then return jsonb_build_object('ok', false, 'error', refused); end if;
  insert into public.referrals (invitee, inviter) values (uid, other);
  return jsonb_build_object('ok', true, 'inviter', other);
end;
$$;

-- Referral progress is shared only during an accepted friendship. Blocking
-- hides both sides of the relationship without changing the reward ledger.
create or replace function public.referral_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_user();
begin
  return (
    with visible as (
      select r.invitee, r.created_at, r.invitee = uid as incoming,
        case when r.invitee = uid then r.inviter else r.invitee end as other,
        case when r.invitee = uid then coalesce(r.invitee_claimed_at, rev.inviter_claimed_at)
             else coalesce(r.inviter_claimed_at, rev.invitee_claimed_at) end is not null as claimed
      from public.referrals r
      left join public.referrals rev on rev.invitee = r.inviter and rev.inviter = r.invitee
      where (r.invitee = uid or r.inviter = uid)
        -- Legacy two-way invitations show the first registration once.
        -- Honour receipts in either direction without rewriting history.
        and (rev.invitee is null or (r.created_at, r.invitee) < (rev.created_at, rev.invitee))
        and not private.blocked_either(r.inviter, r.invitee)
    ), recent as (
      -- Apply the display limit after removing blocked pairs.
      select * from visible where incoming
      union all
      (select * from visible where not incoming order by created_at desc, invitee limit 20)
    ), entries as (
      select r.incoming, r.created_at, r.invitee, jsonb_build_object(
        'user_id', r.other,
        'name', case when r.friends then coalesce(p.display_name, '') else '' end,
        'friends', r.friends,
        'days', case when r.friends then (
          select least(3, count(*)::int) from public.active_days a
          where a.user_id = r.invitee and a.day >= r.created_at::date
        ) else 0 end,
        'claimed', r.claimed
      ) as item
      from (select recent.*, private.are_friends(uid, other) as friends from recent) r
      left join public.profiles p on p.user_id = r.other
    )
    select jsonb_build_object(
      'invited_by', (select item from entries where incoming),
      'invited', (select coalesce(jsonb_agg(item order by created_at desc, invitee), '[]'::jsonb)
                  from entries where not incoming),
      -- These are the caller's own entitlements. Hiding a referral must never
      -- reopen registration, reset the ten-reward limit or revoke a frame.
      'rewarded', (select count(*)::int from public.referrals where inviter = uid and inviter_claimed_at is not null),
      'can_register', not exists (select 1 from public.referrals where invitee = uid)
        and exists (select 1 from auth.users where id = uid and created_at > now() - interval '14 days')
    )
  );
end;
$$;

-- Keep the original claim response and both receipt timestamps. The row lock
-- alone cannot serialize an inviter claiming for two different new players.
create or replace function public.claim_referral(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_user();
  r public.referrals%rowtype;
  rev public.referrals%rowtype;
  days int;
begin
  perform private.lock_account(uid);
  perform private.friend_pair_lock(uid, p_user);
  select * into r from public.referrals
    where (invitee = uid and inviter = p_user) or (inviter = uid and invitee = p_user)
    order by created_at, invitee limit 1 for update;
  if not found then perform private.refuse('not_found'); end if;
  if private.blocked_either(uid, p_user) or not private.are_friends(uid, p_user) then
    perform private.refuse('not_friends');
  end if;
  select count(*) into days from public.active_days a where a.user_id = r.invitee and a.day >= r.created_at::date;
  if days < 3 then perform private.refuse('not_ready'); end if;
  select * into rev from public.referrals where invitee = r.inviter and inviter = r.invitee;
  if r.invitee = uid then
    if coalesce(r.invitee_claimed_at, rev.inviter_claimed_at) is not null then return jsonb_build_object('ok', true, 'fresh', false, 'side', 'invitee'); end if;
    update public.referrals set invitee_claimed_at = now() where invitee = r.invitee;
    return jsonb_build_object('ok', true, 'fresh', true, 'side', 'invitee');
  end if;
  if coalesce(r.inviter_claimed_at, rev.invitee_claimed_at) is not null then return jsonb_build_object('ok', true, 'fresh', false, 'side', 'inviter'); end if;
  if (select count(*) from public.referrals where inviter = uid and inviter_claimed_at is not null) >= 10 then
    perform private.refuse('cap_reached');
  end if;
  update public.referrals set inviter_claimed_at = now() where invitee = r.invitee;
  return jsonb_build_object('ok', true, 'fresh', true, 'side', 'inviter');
end;
$$;

revoke all on function public.register_referral(text), public.referral_status(), public.claim_referral(uuid) from public, anon, authenticated;
grant execute on function public.register_referral(text), public.referral_status(), public.claim_referral(uuid) to authenticated;
