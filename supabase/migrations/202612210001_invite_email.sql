-- Invites by e-mail (21/12/2026). A friend who does not interact with an invite's notice (offline, or the notice
-- closed by itself) gets an e-mail with the link: supabase/functions/invite-email.
-- seen_at: the recipient clicked Entrar or closed the notice (online_invite 'seen'); a new invite clears it.
-- emailed_at: when the last e-mail for this sender and recipient went out (at most one an hour per pair).
alter table public.online_invites add column if not exists seen_at timestamptz;
alter table public.online_invites add column if not exists emailed_at timestamptz;

create or replace function public.online_invite(p_action text default 'list', p_friend uuid default null, p_kind text default 'patio', p_patio uuid default null, p_room text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid:=online_private.require_user(); last_sent timestamptz;
begin
  if p_action='send' then
    if p_friend is null or p_friend=u or not exists(
      select 1 from public.online_friendships where user_low=least(u,p_friend) and user_high=greatest(u,p_friend) and status='accepted'
    ) then raise exception 'FRIEND_NOT_FOUND' using errcode='P0002'; end if;
    if p_kind is null or p_kind not in ('patio','room') or (p_kind='room' and p_room is null)
      or (p_room is not null and p_room !~ '^[A-Za-z0-9_-]{1,64}$') then raise exception 'INVALID_INVITE' using errcode='22023'; end if;
    select created_at into last_sent from public.online_invites where sender_id=u and recipient_id=p_friend for update;
    if last_sent is not null and last_sent > now() - interval '5 seconds' then raise exception 'INVITE_TOO_SOON' using errcode='22023'; end if;
    insert into public.online_invites(sender_id,recipient_id,kind,patio_id,room,created_at,seen_at)
      values(u,p_friend,p_kind,case when p_kind='patio' then p_patio end,p_room,now(),null)
      on conflict(sender_id,recipient_id) do update set kind=excluded.kind,patio_id=excluded.patio_id,room=excluded.room,created_at=excluded.created_at,seen_at=null;
    insert into public.online_social_updates(user_id,revision) values(p_friend,1) on conflict(user_id) do update set revision=public.online_social_updates.revision+1;
    return jsonb_build_object('sent_at',now());
  elsif p_action='seen' then
    -- the recipient interacted with the notice of this sender's invite: no e-mail for it
    update public.online_invites set seen_at=now() where sender_id=p_friend and recipient_id=u and seen_at is null;
    return jsonb_build_object('seen',found);
  elsif p_action<>'list' then
    raise exception 'INVALID_ACTION' using errcode='22023';
  end if;
  -- kept a day (not 10 minutes) so an e-mail can still go out for it; the notice shows only the last 10 minutes
  delete from public.online_invites where recipient_id=u and created_at < now() - interval '1 day';
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'sender_id',i.sender_id,'name',p.display_name,'kind',i.kind,'patio_id',i.patio_id,'patio_name',l.name,'room',i.room,'created_at',i.created_at
    ) order by i.created_at desc)
    from public.online_invites i
    join public.online_profiles p on p.id=i.sender_id
    left join online_private.patio_lobbies l on l.id=i.patio_id
    where i.recipient_id=u and i.created_at >= now() - interval '10 minutes'
  ),'[]'::jsonb);
end $$;
revoke all on function public.online_invite(text,uuid,text,uuid,text) from public, anon;
grant execute on function public.online_invite(text,uuid,text,uuid,text) to authenticated, service_role;

-- Claims the e-mail of an invite for the invite-email function (service role only): returns the invite when it was
-- not seen, is recent and no e-mail went to this pair in the last hour, and marks it e-mailed; otherwise null.
create or replace function online_private.claim_invite_email(p_sender uuid, p_recipient uuid, p_created_at timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i public.online_invites; sender_name text;
begin
  select * into i from public.online_invites where sender_id=p_sender and recipient_id=p_recipient for update;
  if not found or i.created_at <> p_created_at or i.seen_at is not null or i.created_at < now() - interval '10 minutes'
    or (i.emailed_at is not null and i.emailed_at > now() - interval '1 hour') then return null; end if;
  update public.online_invites set emailed_at=now() where sender_id=p_sender and recipient_id=p_recipient;
  select display_name into sender_name from public.online_profiles where id=p_sender;
  return jsonb_build_object('kind',i.kind,'patio_id',i.patio_id,'room',i.room,'sender_name',sender_name);
end $$;
revoke all on function online_private.claim_invite_email(uuid,uuid,timestamptz) from public, anon, authenticated;
grant execute on function online_private.claim_invite_email(uuid,uuid,timestamptz) to service_role;

-- A matching public wrapper, because the function's client reaches only the exposed schema.
create or replace function public.online_claim_invite_email(p_sender uuid, p_recipient uuid, p_created_at timestamptz) returns jsonb
language sql security definer set search_path = '' as $$ select online_private.claim_invite_email(p_sender,p_recipient,p_created_at) $$;
revoke all on function public.online_claim_invite_email(uuid,uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.online_claim_invite_email(uuid,uuid,timestamptz) to service_role;

-- Open matches have no time limit: a private lobby (the one an invite leads to) no longer closes after 30 idle
-- minutes; public lobbies still do. Playing matches never expired.
create or replace function online_private.expire_idle_rooms() returns void
language plpgsql security definer set search_path = '' as $$
declare expired uuid;
begin
  for expired in
    select id
    from public.online_rooms
    where status='open' and is_public and updated_at < clock_timestamp() - interval '30 minutes'
    order by updated_at
    for update skip locked
  loop
    delete from public.online_room_members where room_id=expired;
    update public.online_rooms set status='closed',updated_at=clock_timestamp() where id=expired and status='open';
    perform online_private.refresh_directory(expired);
  end loop;
end $$;
revoke all on function online_private.expire_idle_rooms() from public, anon, authenticated;
