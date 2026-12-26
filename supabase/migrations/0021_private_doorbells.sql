create or replace function public.doorbell_ring(p_host uuid, p_kind text, p_pet_id text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
begin
  perform private.live_rate(uid);
  if p_kind not in ('ring', 'wave-back', 'fuss', 'treat', 'help') then perform private.refuse('bad_action'); end if;
  perform private.require_friend(uid, p_host, true);
  insert into public.friend_presence(user_id, doorbell_from, doorbell_kind, doorbell_pet, doorbell_at, seen_at)
  values (p_host, uid, p_kind, left(coalesce(p_pet_id, ''), 100), now(), '-infinity')
  on conflict (user_id) do update
    set doorbell_from = uid,
        doorbell_kind = excluded.doorbell_kind,
        doorbell_pet = excluded.doorbell_pet,
        doorbell_at = now();
  -- The recipient subscribes to their own channel. The sender cannot read it.
  -- Emit only a wake signal. The persisted bell is consumed once via presence_ping.
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    begin
      perform realtime.send(jsonb_build_object('type','doorbell','kind','ring','from',uid::text),
        'doorbell','doorbell:'||p_host::text,true);
    exception when others then
      raise warning 'Doorbell queued for polling (SQLSTATE %)',sqlstate;
    end;
  end if;
  perform private.bump_friendship(uid, p_host, 'wave');
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.doorbell_ring(uuid,text,text) from public,anon;
grant execute on function public.doorbell_ring(uuid,text,text) to authenticated;
create or replace function private.live_channel_allowed(topic_name text, writing boolean)
returns boolean language plpgsql stable security definer set search_path='' as $$
declare
  u uuid:=auth.uid();
  target uuid;
begin
  if u is null or topic_name is null or topic_name !~ '^(shelf|lobby|doorbell):[0-9a-f-]{36}$' then return false; end if;
  target:=split_part(topic_name,':',2)::uuid;
  if private.dnd_on(u) then return false; end if;
  case split_part(topic_name,':',1)
    when 'shelf' then return exists(select from public.shared_shelf_members m where m.shelf_id=target and m.user_id=u);
    when 'lobby' then return exists(select from public.live_lobbies l where l.id=target and private.live_can_view(l,u)
      and (u in (l.host_id,l.guest_id) or l.jury @> jsonb_build_array(jsonb_build_object('user_id',u::text))));
    when 'doorbell' then return u=target and not writing;
    else return false;
  end case;
exception when invalid_text_representation then return false;
end $$;
revoke all on function private.live_channel_allowed(text,boolean) from public,anon;
grant execute on function private.live_channel_allowed(text,boolean) to authenticated;
